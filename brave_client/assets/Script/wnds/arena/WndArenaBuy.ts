import ComEventHandler from "../../api/event/cc/ComEventHandler";
import { IAsync } from "../../api/event/IAsync";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Handler } from "../../api/utils/handler/Handler";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDItem } from "../../data/excel/CDItem";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { CDArenaGlobal } from "../../data/excel/CDArenaGlobal";
import { E_ArenaGlobal } from "../../data/defs/arena/E_ArenaGlobal";
import { WndIconUtils } from "../utils/WndIconUtils";
import { Loader } from "../../api/io/Loader";



/**
 * 道具-使用
 */
export class WndArenaBuy extends PrefabUIWnd {
    /**当前选中的物品id */
    protected currentItemID = 0;
    costItemData: any;
    item_desc: cc.Node;



    /**
     * 初始化窗体
     * @param id 
     * * @param costData 消耗道具数据
     */
    public init(id: number, costData: any[]): void {
        this.currentItemID = id;
        this.costItemData = costData;
        this.loadUIPrefab('arena/arenaBuy');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        const itemID = this.currentItemID;
        const itemConfig = CDItem.getData(itemID);

        //图标
        const iconNode = NodeUtils.getChildByName(node, E_UIConfig.ComItemPrefabName);
        ComItemNodeUtils.updateInfo(itemConfig.itemType, itemID, iconNode);

        //说明
        const item_desc = NodeUtils.getChildByName(node, 'item_desc').getComponent(cc.RichText);
        item_desc.string = LanguageUtils.getV(itemConfig.name);
        const biaoti_name = NodeUtils.getChildByName(node, 'biaoti_name').getComponent(cc.Label);
        biaoti_name.string = LanguageUtils.getV(1626);

        //区域外关闭
        NodeUtils.touchNodesOutside(node.children, this);

        //取消按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_cancel');
            btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV(208);
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }
        /**消耗道具 */
        {
            const useItem_root = NodeUtils.getChildByName(node, 'useItem_root');
            this.item_desc = NodeUtils.getChildByName(useItem_root, 'item_desc');
            const icon = NodeUtils.getChildByName(useItem_root, 'icon');
            let url = WndIconUtils.getItemIconUrl(this.costItemData[0]);
            Loader.loadDynamicSprite(icon, url);
        }
        const showCount = NodeUtils.getChildByName(node, 'use_num').getComponent(cc.Label);
        const use_title = NodeUtils.getChildByName(node, 'use_title').getComponent(cc.Label);
        use_title.string = LanguageUtils.getV(1627);
        const bar_num = NodeUtils.getChildByName(node, 'bar_num');
        const slider = bar_num.parent.getComponent(cc.Slider);
        const barLength = bar_num.width;


        //购买数量
        let buycount = 1;
        const maxNum = CDArenaGlobal.getData(E_ArenaGlobal.ScrollBuyTime).value;
        const updateCount = (v: number, updateProcess = true) => {

            buycount = MathUtils.clamp(v, 1, maxNum);
            showCount.string = StringUtils.getBigNumberShow(buycount);
            if (updateProcess) {
                slider.progress = maxNum > 0 ? (buycount / maxNum) : 0;
            }
            bar_num.width = slider.progress * barLength;
            this.item_desc.getComponent(cc.Label).string = (this.costItemData[1] * buycount) + '';
        };

        updateCount(1);

        slider.slideEvents[0] = ComEventHandler.create(slider.node, Handler.create(slider.node, () => {
            updateCount(Math.floor(slider.progress * maxNum), false);
        }, null, false));

        //确定按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_confirm');
            btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV(207);
            Button.addDefaultListener(btn, () => {
                this.buy(itemID, buycount);
            });
        }

        //最小按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_minv');
            Button.addDefaultListener(btn, () => {
                updateCount(1);
            });
        }

        //最大按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_maxv');
            Button.addDefaultListener(btn, () => {
                updateCount(maxNum);
            });
        }

        //-
        {
            const btn = NodeUtils.getChildByName(node, 'btn_del_num');
            Button.addDefaultListener(btn, () => {
                updateCount(buycount - 1);
            });
        }

        //+
        {
            const btn = NodeUtils.getChildByName(node, 'btn_add_num');
            Button.addDefaultListener(btn, () => {
                updateCount(buycount + 1);
            });
        }
    }



    /**
     * 购买
     * @param id 
     * @param count 
     */
    protected buy(id: number, count: number): void {
        IAsync.on(Proto.reqArenaBuyReel(count), this, (code: number, num) => {
            if (0 === code) {
                SuspendTip.add('购买成功');
                // WndGetReward.open(drop);
            }
            this.close();
            return true;
        });
    }
}