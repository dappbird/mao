import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_ItemUseType } from "../../data/defs/item/E_ItemUseType";
import { CDFunction } from "../../data/excel/CDFunction";
import { CDItem } from "../../data/excel/CDItem";
import { MyServer } from "../../data/MyServer";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { QualityUtils } from "../../utils/QualityUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndJumpTo } from "../utils/WndJumpTo";
import { WndItemExchange } from "./WndItemExchange";
import { WndItemUse } from "./WndItemUse";

/**
 * 道具-详情
 */
export class WndItemDetail extends PrefabUIWnd {
    /**当前选中的物品id */
    protected currentItemID = 0;


    /**销毁 */
    public destroy(): boolean {
        if (this.scale > 0) {
            cc.tween(this.prefabUINode)
                .to(0.2, { opacity: 0, scale: 0 })
                .call(() => {
                    super.destroy();
                })
                .start();
        }
        else {
            return super.destroy();
        }
    }


    /**
     * 初始化窗体
     * @param id 
     */
    public init(id: number): void {
        this.currentItemID = id;
        this.loadUIPrefab('zhuangbei/item_detail');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        const itemId = this.currentItemID;
        const itemConfig = CDItem.getData(itemId);

        //防止自适应界面闪烁
        const oldOpacity = node.opacity;
        node.opacity = 0;
        node.scale = 0.618;
        ITimer.frameOnce(5, node, () => {
            cc.tween(node).to(0.618, { opacity: oldOpacity, scale: 1 }, { easing: 'elasticOut' }).start();
        });

        //点击区域外关闭
        NodeUtils.touchNodesOutside([node], this);

        //图标
        const iconNode = NodeUtils.getChildByName(node, E_UIConfig.ComItemPrefabName);
        ComItemNodeUtils.updateInfo(itemConfig.itemType, itemId, iconNode, null, 0, true);

        //名称
        const item_name = NodeUtils.getChildByName(node, 'item_name').getComponent(cc.Label);
        item_name.string = LanguageUtils.getV(itemConfig.name);
        item_name.node.color = QualityUtils.getQualityColor(itemConfig.color);

        //数量
        const item_num = NodeUtils.getChildByName(node, 'item_num').getComponent(cc.Label);
        item_num.string = '拥有数量: ' + StringUtils.getBigNumberShow(MyServer.sdPlayer.getItemNum(itemId) + '');

        //提示按钮
        const btn_tip = NodeUtils.getChildByName(node, 'btn_tip');
        Button.addDefaultListener(btn_tip, () => {
            //TODO
            SuspendTip.add('功能暂未开放，敬请期待');
        });

        //说明
        const item_desc_text = NodeUtils.getChildByName(node, 'item_desc_text').getComponent(cc.RichText);
        item_desc_text.string = LanguageUtils.getV(itemConfig.desc);

        //来源
        const how_to_get = NodeUtils.getChildByName(node, 'how_to_get');
        const getWayPrefab = NodeUtils.getChildByName(how_to_get, 'get_way');
        const ways = itemConfig.gainWay;
        let haveGainWay = false;

        getWayPrefab.active = false;

        for (let i = 0, len = ways.length; i < len; i++) {
            const cf = CDFunction.getData(ways[i]);
            if (!cf) {
                continue;
            }
            haveGainWay = true;
            const gwp = NodeUtils.instantiate(getWayPrefab);
            getWayPrefab.parent.addChild(gwp);

            const get_info = NodeUtils.getChildByName(gwp, 'get_info').getComponent(cc.RichText);
            const btn_goto_get = NodeUtils.getChildByName(gwp, 'btn_goto_get');
            get_info.string = LanguageUtils.getV(cf.accessDesc);
            let isUnLock = WndJumpTo.modelisUnlock(cf.jumpid);
            btn_goto_get.active = cf.jumpid > 0 && isUnLock;

            Button.addDefaultListener(btn_goto_get, () => {
                this.gotoFunctionJumpPage(cf.jumpid);
            });
        }

        if (!haveGainWay) {
            const gwp = NodeUtils.instantiate(getWayPrefab);
            getWayPrefab.parent.addChild(gwp);

            const get_info = NodeUtils.getChildByName(gwp, 'get_info').getComponent(cc.RichText);
            const btn_goto_get = NodeUtils.getChildByName(gwp, 'btn_goto_get');
            get_info.string = '暂无来源信息';
            btn_goto_get.active = false;
        }

        //使用按钮
        const btn_use = NodeUtils.getChildByName(node, 'btn_use');
        if (itemConfig.useType === E_ItemUseType.Unknown
            || (itemConfig.useType === E_ItemUseType.Consume && 0 === itemConfig.useJumpID)) {
            btn_use.active = false;
        }
        else {
            btn_use.active = true;
            Button.addDefaultListener(btn_use, () => {
                switch (itemConfig.useType) {
                    case E_ItemUseType.Unknown:
                    case E_ItemUseType.Consume:
                        this.gotoUseJumpPage(itemConfig.useJumpID);
                        break;

                    case E_ItemUseType.RandomBox:
                    case E_ItemUseType.Chapter:
                        (WndItemUse.open(itemId) as PrefabUIWnd).openSuccessCloseCb = this;
                        break;

                    case E_ItemUseType.SelectBox:
                        (WndItemExchange.open(itemId) as PrefabUIWnd).openSuccessCloseCb = this;
                        break;

                    case E_ItemUseType.DropId:
                        {
                            const h = MyServer.sdPlayer.getItemNum(itemId);
                            if (h < itemConfig.useValue_2) {
                                SuspendTip.add(LanguageUtils.getV(itemConfig.name) + LanguageUtils.getV(224));
                            }
                            else {
                                (WndItemUse.open(itemId) as PrefabUIWnd).openSuccessCloseCb = this;
                            }
                        }
                        break;

                    default:
                        console.log('未知的道具使用类型, type = ' + itemConfig.useType);
                        break;
                }
            });
        }
    }


    /**
     * 去获取
     * @param jumpId 
     */
    protected gotoFunctionJumpPage(jumpId: number): void {

        WndJumpTo.process(jumpId, null);
    }


    /**
     * 去使用
     * @param jumpId 
     * @returns 
     */
    protected gotoUseJumpPage(jumpId: number): void {
        //TODO
        WndJumpTo.process(jumpId, null);
    }
}