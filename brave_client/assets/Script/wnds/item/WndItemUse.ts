import ComEventHandler from "../../api/event/cc/ComEventHandler";
import { IAsync } from "../../api/event/IAsync";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Handler } from "../../api/utils/handler/Handler";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_ItemUseType } from "../../data/defs/item/E_ItemUseType";
import { CDItem } from "../../data/excel/CDItem";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";



/**
 * 道具-使用
 */
export class WndItemUse extends PrefabUIWnd {

    /**当前选中的物品id */
    protected currentItemID = 0;



    /**
     * 初始化窗体
     * @param id 
     */
    public init(id: number): void {
        this.currentItemID = id;
        this.loadUIPrefab('zhuangbei/item_use');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        const itemId = this.currentItemID;
        const itemConfig = CDItem.getData(itemId);

        //图标
        const iconNode = NodeUtils.getChildByName(node, E_UIConfig.ComItemPrefabName);
        ComItemNodeUtils.updateInfo(itemConfig.itemType, itemId, iconNode, null, -1, true);

        //说明
        const item_desc = NodeUtils.getChildByName(node, 'item_desc').getComponent(cc.RichText);
        item_desc.string = LanguageUtils.getV(itemConfig.desc);

        //提示按钮
        const btn_tip = NodeUtils.getChildByName(node, 'btn_tip');
        Button.addDefaultListener(btn_tip, () => {
            //TODO
            SuspendTip.add('功能暂未开放，敬请期待');
        });

        //区域外关闭
        NodeUtils.touchNodesOutside(node.children, this);

        //取消按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_cancel');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        const showCount = NodeUtils.getChildByName(node, 'use_num').getComponent(cc.Label);
        const bar_num = NodeUtils.getChildByName(node, 'bar_num');
        const slider = bar_num.parent.getComponent(cc.Slider);
        const barLength = bar_num.width;


        //使用数量
        let useCount = 0;
        const updateCount = (v: number, updateProcess = true) => {
            let maxNum = MyServer.sdPlayer.getItemNum(itemId);
            if (itemConfig.useType === E_ItemUseType.DropId && itemConfig.useValue_2 > 1) {
                maxNum = Math.floor(maxNum / itemConfig.useValue_2);
            }
            useCount = MathUtils.clamp(v, 0, maxNum);
            showCount.string = StringUtils.getBigNumberShow(useCount);
            if (updateProcess) {
                slider.progress = maxNum > 0 ? (useCount / maxNum) : 0;
            }
            bar_num.width = slider.progress * barLength;
        };
        updateCount(MyServer.sdPlayer.getItemNum(itemId));
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), slider.node, (id: number) => {
            if (id === itemId) {
                updateCount(useCount);
            }
        });
        slider.slideEvents[0] = ComEventHandler.create(slider.node, Handler.create(slider.node, () => {
            const maxNum = MyServer.sdPlayer.getItemNum(itemId);
            updateCount(Math.floor(slider.progress * maxNum), false);
        }, null, false));

        //确定按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_confirm');
            Button.addDefaultListener(btn, () => {
                this.useItem(itemId, useCount);
            });
        }

        //最小按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_minv');
            Button.addDefaultListener(btn, () => {
                updateCount(Math.min(1, MyServer.sdPlayer.getItemNum(itemId)));
            });
        }

        //最大按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_maxv');
            Button.addDefaultListener(btn, () => {
                const v = MyServer.sdPlayer.getItemNum(itemId);
                if (itemConfig.useType === E_ItemUseType.DropId && itemConfig.useValue_2 > 1) {
                    updateCount(Math.floor(v / itemConfig.useValue_2));
                }
                else {
                    updateCount(v);
                }
            });
        }

        //-
        {
            const btn = NodeUtils.getChildByName(node, 'btn_del_num');
            Button.addDefaultListener(btn, () => {
                updateCount(useCount - 1);
            });
        }

        //+
        {
            const btn = NodeUtils.getChildByName(node, 'btn_add_num');
            Button.addDefaultListener(btn, () => {
                updateCount(useCount + 1);
            });
        }
    }



    /**
     * 使用物品
     * @param id 
     * @param count 
     */
    protected useItem(id: number, count: number): void {
        IAsync.on(Proto.reqUseItem(id, count), this.prefabUINode, (c: number, drop: string) => {
            if (c === 0) {
                // SuspendTip.add('开箱成功');
                WndGetReward.open(drop);
            }
            if (1 === c) {
                SuspendTip.add('使用方式不对');
            }
            return true;
        });
    }
}