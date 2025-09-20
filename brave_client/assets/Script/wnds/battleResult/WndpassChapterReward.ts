
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { CDItem } from "../../data/excel/CDItem";
import { CDUnitLv } from "../../data/excel/CDUnitLv";
import { CEUnitLv } from "../../data/excel_extend/CEUnitLv";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";


/**
 * 主线关卡通过章节奖励提示
 */
export class WndpassChapterReward extends PrefabUIWnd {

    /**奖励数据 */
    dropData: SDDrop = null;
    /**奖励文字 */
    dropStr: string = null;

    public init(content: string): void {
        if (!content || content.length === 0) {
            this.close();
            return;
        }
        this.dropStr = content;
        //解析json
        const drop = SDDrop.create();
        this.dropData = drop;
        try {
            drop.initByDropString(content);
        }
        catch (e) {
            SuspendTip.add('解析掉落数据失败');
            this.close();
            drop.destroy();
            return;
        }
        this.loadUIPrefab('battleResult/passChapterReward');
    }

    protected initPrefabUI(node: cc.Node): void {
        let count = 0;
        ITimer.frameLoop(60, this, () => {
            count++;
            if (count >= 5) {
                WndGetReward.open(this.dropStr);
                this.close();
            }
        })

        NodeUtils.touchNodesOutside([node], this, () => {
            WndGetReward.open(this.dropStr);
            this.close();
        });

        const battle_biaoti = NodeUtils.getChildByName(node, 'battle_biaoti');
        battle_biaoti.children[0].getComponent(cc.Label).string = LanguageUtils.getV(2301);
        const title_root = NodeUtils.getChildByName(node, 'title_root');
        title_root.children[2].getComponent(cc.Label).string = LanguageUtils.getV(671);

        let button_c = NodeUtils.getChildByName(node, 'button_c');
        button_c.children[0].getComponent(cc.Label).string = LanguageUtils.getV(603);
        Button.addDefaultListener(button_c, () => {
            WndGetReward.open(this.dropStr);
            this.close();
        })

        //经验
        {
            const bg = NodeUtils.getChildByName(node, 'player_bg_exp');
            const title = NodeUtils.getChildByName(bg, 'title').getComponent(cc.Label);
            const bar = NodeUtils.getChildByName(bg, 'bar');
            const label = NodeUtils.getChildByName(bg, 'label').getComponent(cc.Label);

            const update = () => {
                let lv = MyServer.sdPlayer.playerInfo.level;
                const unitLv = CDUnitLv.getData(lv);
                if (!unitLv) {
                    let maxExp = CDUnitLv.getData(lv - 1);
                    title.string = 'Lv.' + (lv - 1);
                    label.string = maxExp + '/' + maxExp;
                    bar.width = bg.width;
                    return;
                }
                const maxExp = unitLv.exp;
                let exp = MyServer.sdPlayer.getItemNum(E_ItemID.Exp);
                exp -= CEUnitLv.lvExpCount[lv - 1];
                title.string = 'Lv.' + lv;
                label.string = exp + '/' + maxExp;
                bar.width = bg.width * MathUtils.clamp(exp / maxExp, 0, 1);
            };

            update();
        }

        //奖励
        {

            let itemIdList = [];
            let typeList = [];
            let itemNumList = [];
            //唯一性
            {
                const idList = this.dropData.uniqIds;

                for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
                    const list = idList[itemType];
                    for (let i = 0, l2 = list.length; i < l2; i++) {
                        itemIdList.push(list[i]);
                        typeList.push(itemType);
                        itemNumList.push(0);
                    }
                }
                //邮件中的物品
                if (this.dropData.inBagMailId > 0) {
                    const mail = MyServer.sdPlayer.mailBox.getMail(this.dropData.inBagMailId);
                    if (mail
                        && mail.drop
                        && mail.drop.getEquipKeys().length > 0) {
                        const ks = mail.drop.getEquipKeys();
                        const vs = mail.drop.getEquipValues();
                        for (let i = 0, len = ks.length; i < len; i++) {
                            itemIdList.push(ks[i]);
                            typeList.push(E_ItemType.Equip);
                            itemNumList.push(0);
                        }
                    }
                }
            }

            //可叠加道具
            {
                const ks = this.dropData.itemMap.getKeys();
                const vs = this.dropData.itemMap.getValues();
                for (let i = 0, len = ks.length; i < len; i++) {
                    const config = CDItem.getData(ks[i]);
                    if (config) {
                        itemIdList.push(ks[i]);
                        typeList.push(config.itemType);
                        itemNumList.push(vs[i]);
                    }
                    else {
                        console.error('drop info error , drop id = ' + ks[i] + '.');
                    }
                }
            }
            const uinqIDLen = this.dropData.getUniqIDLength();
            let scroll_view_root = NodeUtils.getChildByName(node, 'scroll_view_root');
            let wupinkuang_01 = NodeUtils.getChildByName(scroll_view_root, 'wupinkuang_01');
            //生成列表
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < itemIdList.length) {
                    typeID[0] = typeList[idx];
                    typeID[1] = itemIdList[idx];
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, id: number, cell: cc.Node, idx) => {
                // ComItemNodeUtils.updateInfo(type, id, cell, 'default', 0, false, true);
                ComItemNodeUtils.updateInfo(type, id, cell, 'default', 0, false, idx >= uinqIDLen, itemNumList[idx]);
            };
            const innerViewConfig: ScrollViewConfiguration = { cellDx: 15, autoInMiddle: true };
            const ctrl = ScrollViewUtils.createCells(scroll_view_root, wupinkuang_01, getCellTypeID, updateCell, false, innerViewConfig,);
            ctrl.resetCapacity(itemIdList.length);
        }

    }
}