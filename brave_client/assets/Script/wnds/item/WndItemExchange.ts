import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDItem } from "../../data/excel/CDItem";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { CEDropChoose } from "../../data/excel_extend/CEDropChoose";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { QualityUtils } from "../../utils/QualityUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";

/**
 * 道具-兑换
 */
export class WndItemExchange extends PrefabUIWnd {

    /**当前选中的物品id */
    protected currentItemID = 0;

    /**
     * 初始化窗体
     * @param id 
     */
    public init(id: number): void {
        this.currentItemID = id;
        this.loadUIPrefab('zhuangbei/item_exchange');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        const itemID = this.currentItemID;
        const itemConfig = CDItem.getData(itemID);

        //区域外关闭
        NodeUtils.touchNodesOutside(node.children, this);

        //名称
        {
            const nameL = NodeUtils.getChildByName(node, 'item_name').getComponent(cc.Label);
            nameL.string = LanguageUtils.getV(itemConfig.name);
            nameL.node.color = QualityUtils.getQualityColor(itemConfig.color);
        }

        //图标
        let curUseCount = 0;
        let updateUseCount: Function = null;
        {
            const base = NodeUtils.getChildByName(node, 'item_icon');
            const iconNode = NodeUtils.getChildByName(base, E_UIConfig.ComItemPrefabName);
            ComItemNodeUtils.updateInfo(itemConfig.itemType, itemID, iconNode, null, 0, true);

            //当前使用数量
            const cur_use_num = NodeUtils.getChildByName(node, 'cur_use_num').getComponent(cc.Label);
            updateUseCount = () => {
                const maxItemCount = MyServer.sdPlayer.getItemNum(itemID);
                cur_use_num.string = StringUtils.getBigNumberShow(curUseCount) + '/' + StringUtils.getBigNumberShow(maxItemCount);
            };
            updateUseCount();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), node, (id: number) => {
                if (id === itemID) {
                    updateUseCount();
                }
            });
        }

        //说明
        const item_desc = NodeUtils.getChildByName(node, 'item_desc').getComponent(cc.RichText);
        item_desc.string = LanguageUtils.getV(itemConfig.desc);

        //提示按钮
        const btn_tip = NodeUtils.getChildByName(node, 'btn_tip');
        Button.addDefaultListener(btn_tip, () => {
            //TODO
            SuspendTip.add('功能暂未开放，敬请期待');
        });

        const scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
        const prefab = NodeUtils.getChildByName(node, 'reward_list').children[0];

        //可获取的对象
        const chooseConfigs = CEDropChoose.getData(itemConfig.useValue_1);
        const selIDs: number[] = [];
        const selCounts: number[] = [];
        for (let i = 0, len = chooseConfigs.length; i < len; i++) {
            selIDs[i] = chooseConfigs[i].id;
            selCounts[i] = 0;
        }

        const update = (addv: number, dropIdx: number, numl: cc.Label) => {
            const maxItemCount = MyServer.sdPlayer.getItemNum(itemID);
            let success = 0 === addv;
            if (!success) {
                if (addv < 0) {
                    success = addv + selCounts[dropIdx] >= 0;
                }
                else {
                    success = addv + selCounts[dropIdx] <= maxItemCount;
                    if (!success) {
                        SuspendTip.add('兑换道具不足，无法增加');
                    }
                }
                if (success) {
                    selCounts[dropIdx] += addv;
                    curUseCount += addv;
                    updateUseCount();
                }
            }

            if (success) {
                numl.string = '' + selCounts[dropIdx];
            }
        };

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < chooseConfigs.length) {
                typeID[0] = chooseConfigs[idx].itemType;
                typeID[1] = chooseConfigs[idx].itemid;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: E_ItemType, id: number, cell: cc.Node, dropIdx: number) => {
            //icon
            const iconNode = NodeUtils.getChildByName(cell, E_UIConfig.ComItemPrefabName);
            ComItemNodeUtils.updateInfo(type, id, iconNode, null, 0, false, true);

            //兑换数量
            const exchange_num = NodeUtils.getChildByName(cell, 'exchange_num').getComponent(cc.Label);
            exchange_num.string = '' + chooseConfigs[dropIdx].num;

            //数量
            const numl = NodeUtils.getChildByName(cell, 'sel_num').getComponent(cc.Label);
            numl.string = '' + selCounts[dropIdx];

            //+
            const btn_inc = NodeUtils.getChildByName(cell, 'btn_inc');
            Button.removeDefaultListener(btn_inc);
            Button.addDefaultListener(btn_inc, () => {
                update(1, dropIdx, numl);
            });

            //-
            const btn_dec = NodeUtils.getChildByName(cell, 'btn_dec');
            Button.removeDefaultListener(btn_dec);
            Button.addDefaultListener(btn_dec, () => {
                update(-1, dropIdx, numl);
            });
        };

        const ctrl = ScrollViewUtils.createCells(scrollRoot, prefab, getCellTypeID, updateCell, true, { rowColSize: 3, cellDx: 10, cellDy: 10 });
        ctrl.resetCapacity(chooseConfigs.length);

        const clearSel = () => {
            for (let i = 0, len = selCounts.length; i < len; i++) {
                selCounts[i] = 0;
            }
            curUseCount = 0;
            updateUseCount();
            ctrl.updateAll();
        };

        //取消按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_clear');
            Button.addDefaultListener(btn, clearSel);
        }

        //确定按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_sure');
            Button.addDefaultListener(btn, () => {
                this.useItem(itemID, selIDs, selCounts, clearSel);
            });
        }
    }


    /**
     * 使用物品
     * @param id 
     * @param selIDs 
     * @param selCounts 
     * @param successCB 
     */
    protected useItem(id: number, selIDs: number[], selCounts: number[], successCB: Function): void {
        const info: number[] = [];
        for (let i = 0, len = selCounts.length; i < len; i++) {
            if (selCounts[i] > 0) {
                info.push(selIDs[i], selCounts[i]);
            }
        }

        //发送协议
        IAsync.on(Proto.reqUseItem(id, undefined, info), this.prefabUINode, (c: number, drop: string) => {
            if (c === 0) {
                // SuspendTip.add('兑换成功');
                WndGetReward.open(drop);
                successCB && successCB();
            }
            if (1 === c) {
                SuspendTip.add('使用方式不对');
            }
            return true;
        });
    }
}