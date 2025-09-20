
import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { E_Consts } from "../../consts/Consts";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { CDItem } from "../../data/excel/CDItem";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { Equip } from "../../data/struct/Equip";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { CommonTop2Layer } from "./layers/CommonTop2Layer";
import { PrefabUIWnd } from "./PrefabUIWnd";
import { SuspendTip } from "./SuspendTip";


/**通用-获取奖励*/
export class WndGetReward extends PrefabUIWnd {
    
    //奖励ID列表
    RewardIDList: number[] = [];

    //初始化
    public init(content: string): void {
        if (!content || content.length === 0) {
            this.close();
            return;
        }

        //解析json
        const drop = SDDrop.create();
        try {
            drop.initByDropString(content);
        }
        catch (e) {
            SuspendTip.add('解析掉落数据失败');
            this.close();
            drop.destroy();
            return;
        }

        //导入ui
        this.loadUIPrefab('ui/com/get_reward', (node: cc.Node) => {
            if (!node) {
                this.close();
                drop.destroy();
                return;
            }
            NodeUtils.touchNodesOutside([node], this, () => {
                for (let i = 0; i < CommonTop2Layer.ITEM_IDS.length; ++i) {
                    let itemID = CommonTop2Layer.ITEM_IDS[i];
                    if (this.RewardIDList.indexOf(itemID) >= 0) {
                        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.E_getItemEff), this.RewardIDList);
                    }
                }
                this.close();
            });
            const content = NodeUtils.getChildByName(node, 'content');
            const colsPrefab = NodeUtils.getChildByName(content, 'col_list');
            const colsSize = colsPrefab.childrenCount;

            const pos1 = NodeUtils.getChildByName(node, 'pos1');
            Button.addDefaultListener(pos1);

            let titleSpine = NodeUtils.getChildByName(node, 'spine1');
            let trackIndex = titleSpine.getComponent(sp.Skeleton).setAnimation(0, 'huodejiangli', false);
            titleSpine.getComponent(sp.Skeleton).setTrackCompleteListener(trackIndex, () => {
                titleSpine.destroy();
            });

            //开始组织界面
            let count = 0;
            /**奖励总数 */
            let rewardNum = 0;
            let children: cc.Node[] = null;
            /**计算奖励总数   drop.getDropCount()不完整 */
            let countRewardNum = () => {
                if (drop.inBagMailId > 0) {
                    const mail = MyServer.sdPlayer.mailBox.getMail(drop.inBagMailId);
                    if (mail
                        && mail.drop
                        && mail.drop.getEquipKeys().length > 0) {
                        const ks = mail.drop.getEquipKeys();
                        rewardNum += ks.length;
                    }
                }
                const idList = drop.uniqIds;
                for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
                    const list = idList[itemType];
                    for (let i = 0, l2 = list.length; i < l2; i++) {
                        if (list[i]) {
                            rewardNum++;
                        }
                    }
                }
                const ks = drop.itemMap.getKeys();
                for (let i = 0, len = ks.length; i < len; i++) {
                    const config = CDItem.getData(ks[i]);
                    if (config) {
                        rewardNum++;
                    }
                }

            }
            countRewardNum();
            const uinqIDLen = drop.getUniqIDLength();
            const iconSpine = NodeUtils.getChildByName(node, 'spine2');

            const addShow = (type: E_ItemType, id: number, num: number, equip?: Equip) => {
                if (0 === count % colsSize) {
                    if (count < colsSize) {
                        children = colsPrefab.children;
                    }
                    else {
                        const cols = NodeUtils.instantiate(colsPrefab);
                        colsPrefab.parent.addChild(cols);
                        children = cols.children;
                    }
                    for (let i = 1; i < colsSize; i++) {
                        children[i].active = false;
                    }
                }

                const infoNode = children[count % colsSize];
                ITimer.once(count * 100, this, () => {
                    let spineNode = cc.instantiate(iconSpine);
                    spineNode.active = true;
                    infoNode.addChild(spineNode);
                    spineNode.getComponent(sp.Skeleton).setAnimation(0, 'jiangliguang', false);
                    infoNode.active = true;
                });

                this.RewardIDList.push(id);
                ComItemNodeUtils.updateInfo(type, id, infoNode, undefined, equip ? 1 : 0, false, count >= uinqIDLen && !equip, num);

                count++;
            };

            //奖励数超过每行最大个数 layout不启用
            if (rewardNum > colsSize) {
                colsPrefab.getComponent(cc.Layout).enabled = false;
            }
            let layout = content.getComponent(cc.Layout);
            layout.paddingTop = rewardNum > colsSize ? 20 : 90;
            layout.updateLayout();

            //唯一性
            {
                const idList = drop.uniqIds;

                for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
                    const list = idList[itemType];
                    for (let i = 0, l2 = list.length; i < l2; i++) {
                        let euqip = MyServer.sdPlayer.equipManager.getEquip(list[i]);
                        addShow(itemType, list[i], 0, euqip);
                    }
                }
                //邮件中的物品
                if (drop.inBagMailId > 0) {
                    const mail = MyServer.sdPlayer.mailBox.getMail(drop.inBagMailId);
                    if (mail
                        && mail.drop
                        && mail.drop.getEquipKeys().length > 0) {
                        const ks = mail.drop.getEquipKeys();
                        const vs = mail.drop.getEquipValues();
                        for (let i = 0, len = ks.length; i < len; i++) {
                            addShow(E_ItemType.Equip, ks[i], 0, vs[i]);
                        }
                    }
                }
            }

            //可叠加道具
            {
                const ks = drop.itemMap.getKeys();
                const vs = drop.itemMap.getValues();
                for (let i = 0, len = ks.length; i < len; i++) {
                    const config = CDItem.getData(ks[i]);
                    if (config) {
                        addShow(config.itemType, ks[i], vs[i]);
                    }
                    else {
                        console.error('drop info error , drop id = ' + ks[i] + '.');
                    }
                }
            }

            drop.destroy();

            //没有实际奖励
            if (count === 0) {
                this.close();
            }
        });

        AudioMgr.play('UI_item_get', null, false, E_Consts.EFFGROUP);
    }
}