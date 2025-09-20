import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { CDBuyTimeLimit } from "../../data/excel/CDBuyTimeLimit";
import { CDItem } from "../../data/excel/CDItem";
import { CDShopGood } from "../../data/excel/CDShopGood";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import { MyServer } from "../../data/MyServer";
import { SDShop } from "../../data/server/SDShop";
import { ShopManager } from "../../data/struct/ShopManager";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndShopConfirm } from "./WndShopConfirm";
import { StringUtils } from "../../api/utils/StringUtils";
import { SDActivity } from "../../data/server/SDActivity";
import { ITimer } from "../../api/timer/ITimer";
import { CDShop } from "../../data/excel/CDShop";
import { shopTool } from "./shopTool";
import { SDRandomEvent } from "../../data/server/SDRandomEvent";
import { E_RandomEventType } from "../../data/defs/random_event/E_RandomEventType";
import { TimerUtils } from "../../api/timer/TimerUtils";

/**随机事件----神秘商店 */
export class WndMysteryShop extends PrefabUIWnd {
    /**标签页事件名 */
    tabBtnEventName: string;
    /**列表容器 */
    pageViews: cc.Node[] = [];
    /**翻页控制*/
    pageCtrl: PageViewCtrl;
    /**列表底部翻页节点 */
    pagePre: cc.Node;
    /**当前翻页 */
    curPageView: cc.PageView;
    /** 免费刷新UI */
    refreshNumsLb: cc.Node;
    /**消耗道具刷新UI */
    refreshItemNode: cc.Node;
    /**商店ID */
    curShopID: number;
    /**商店刷新按钮 */
    btnRefresh: cc.Node;


    /**初始化 */
    public init(shopType: E_ShopId): void {
        this.curShopID = shopType;
        this.loadUIPrefab('shop/mysteryShop')
    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        NodeUtils.touchNodesOutside([NodeUtils.getChildByName(this.prefabUINode, 'bg_root')], this);
        this.initUI();
    }

    /**初始化UI */
    private initUI() {
        /**活动倒计时 */
        {
            let lb = NodeUtils.getChildByName(this.prefabUINode, 'time_lb').getComponent(cc.Label);
            let key = LanguageUtils.getV(1713);
            let sdp = MyServer.sdPlayer;
            let events = SDRandomEvent.getEventListByType(sdp, E_RandomEventType.MysticalShop);
            ITimer.frameLoop(1, lb, () => {
                let time = shopTool.getMysteryRemainTime(events[0]);
                let des = TimerUtils.getTimeDesc(time, 2);
                lb.string = key + des;
                if (time <= 0) {
                    this.close();
                    return;
                }

            })
        }
        //点击关闭
        {
            let key = LanguageUtils.getV(1706);
            let lb = NodeUtils.getChildByName(this.prefabUINode, 'closeTips').getComponent(cc.Label);
            lb.string = key;
        }
        this.createView(this.curShopID);
    }

    /**初始化商店列表 
     * 
     * @param showId 商店ID
     * @returns 
     */
    private createView(showId: number) {
        if (this.pageViews && this.pageViews[showId - 1]) {
            return;
        }
        let pageRoot = NodeUtils.getChildByName(this.prefabUINode, 'shop_viewBg');
        let shopItem = NodeUtils.getChildByName(this.prefabUINode, 'shop_item');
        const typeList = [];
        const idList = [];
        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = typeList[idx];
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        }
        const updateCell = (type: any, id: number, cell: cc.Node) => {
            this.initItemInfo(type, id, cell);
        }

        //每页数量
        this.pageCtrl = PageViewUtils.createCells(
            pageRoot,
            shopItem,
            getCellTypeID,
            updateCell,
            {
                pageRowCount: 2,
                pageColCount: 3,
                cellDy: 30
            }
        );
        this.getTypeIdList(typeList, idList, showId);
        //更新总量
        this.pageCtrl.resetCapacity(idList.length);

        //商店更新
        IAsync.on(ShopManager.EVENT_ID, pageRoot, () => {
            typeList.length = 0;
            idList.length = 0;
            this.getTypeIdList(typeList, idList, showId);
            this.pageCtrl.resetCapacity(idList.length);
            this.pageCtrl.updateAll();
        });
    }

    /**初始化商品信息
     * 
     * @param type 商品类型
     * @param id 商品ID
     * @param cell 节点
     */
    private initItemInfo(type: number, id: number, cell: cc.Node) {
        let shopDt = SDShop.getShopByConfigId(MyServer.sdPlayer, type, true);
        let curGoodDt = CDShopGood.getData(id) || CDShopGood.getData(1001);
        /**商品ID */
        let shopitemID = curGoodDt.itemId;
        /**商品数据 */
        let shopItemDt = CDItem.getData(shopitemID) ? CDItem.getData(shopitemID) : CDItem.getData(1111523);

        //标题
        let title = NodeUtils.getChildByName(cell, 'item_title');
        title.getComponent(cc.Label).string = LanguageUtils.getV(shopItemDt ? shopItemDt.name : 0);
        //消耗道具图标
        let use_icon = NodeUtils.getChildByName(cell, 'use_icon');
        let useItemID = curGoodDt.costItemId; //消耗道具ID
        let useItemDt = CDItem.getData(useItemID) || CDItem.getData(1010004);
        let iconUrl = WndIconUtils.getItemIconUrl(useItemDt);
        Loader.loadDynamicSprite(use_icon, iconUrl);
        //商品信息
        let buyIcon = NodeUtils.getChildByName(cell, E_UIConfig.ComItemPrefabName);
        ComItemNodeUtils.updateInfo(shopItemDt ? shopItemDt.itemType : 0, shopItemDt.id, buyIcon, undefined, 0, false, true, curGoodDt.itemNum);
        let lv = buyIcon.getChildByName('lv1');
        //显示获得的装备等级
        lv.active = shopItemDt.itemType === E_ItemType.Equip;
        if (lv.active) {
            lv.getComponent(cc.Label).string = 'lv.' + shopDt.getItem(id).equipLevel.toString();
        }
        //当前价格
        let use_num = NodeUtils.getChildByName(cell, 'use_num');
        let discountsNum = curGoodDt.discountsNum;
        let useItemNum = curGoodDt.costItemNum;
        let curCost = Math.round(curGoodDt.discountsCorner > 0 ? useItemNum * (100 - discountsNum) / 100 : useItemNum);
        use_num.getComponent(cc.Label).string = StringUtils.getBigNumberShow(curCost.toString());

        //折扣
        let zhekou = NodeUtils.getChildByName(cell, 'zhekouNum');
        let shop_zhekou = NodeUtils.getChildByName(cell, 'shop_zhekou');
        zhekou.getComponent(cc.Label).string = LanguageUtils.getV(5200403).replace('%s', discountsNum.toString());
        shop_zhekou.active = curGoodDt.discountsCorner > 0;

        //原价
        let original_num = NodeUtils.getChildByName(cell, 'original_num');
        original_num.getComponent(cc.Label).string = '原价:' + StringUtils.getBigNumberShow(useItemNum);
        original_num.active = curGoodDt.showNum > 0;

        //推荐角标
        let tuijian_ui = NodeUtils.getChildByName(cell, 'tuijian_ui');
        tuijian_ui.active = curGoodDt.showCorner > 0;
        tuijian_ui.zIndex = cc.macro.MAX_ZINDEX

        //剩余购买次数
        let limitNum = 0; //限购次数
        let limitID = curGoodDt.limitId;
        if (limitID > 0) {
            limitNum = CDBuyTimeLimit.getData(limitID).times || 1;
        } else {
            limitNum = 1;
        }
        let alBuyNum = shopDt.getItem(id).buyTimes; //已购买次数
        let surplus = NodeUtils.getChildByName(cell, 'surplusNum');
        let saled_sp = NodeUtils.getChildByName(cell, 'saled_sp');
        let saled_mask = NodeUtils.getChildByName(cell, 'saled_mask');
        let surplusNum = limitNum - alBuyNum;
        surplus.getComponent(cc.Label).string = '剩余次数:' + surplusNum;
        surplus.active = surplusNum > 0;
        saled_sp.active = surplusNum <= 0;
        saled_mask.active = surplusNum <= 0;
        //点击购买
        let clickNode = NodeUtils.getChildByName(cell, 'clickNode');
        Button.removeDefaultListener(clickNode);
        Button.addDefaultListener(clickNode, (e) => {
            let cell = e.currentTarget;
            //稀缺的消耗道具 弹二次框
            if (useItemDt.rare > 0) {
                let sendArgs = [type, id, 1];
                WndShopConfirm.open(useItemDt, curCost, sendArgs);
            } else {
                this.goBuy(type, id, 1);
            }

        });
    }

    /**购买*/
    private goBuy(shopId: number, goodId: number, times: number) {
        IAsync.on(Proto.reqShopBuy(shopId, goodId, times), this, (code: number, drop) => {
            if (0 === code) {
                //SuspendTip.add('购买成功')
                WndGetReward.open(drop);
            }
            return true;
        });
    }

    /**赋值数据
     * 
     * @param typeList 商店类型
     * @param idList 商品ID数组
     *  @param shopType 商店类型
     */
    private getTypeIdList(typeList: number[], idList: number[], shopType: number) {
        let shopDt = SDShop.getShopByConfigId(MyServer.sdPlayer, shopType, true);
        if (!shopDt) {
            SuspendTip.add('服务器下发列表数据为空');
            return;
        }
        let shopKeys = shopDt.getItemKeys();
        for (let i = 0; i < shopKeys.length; ++i) {
            idList.push(shopKeys[i]);
            typeList.push(shopType);
        }
    }


    /**获取活动结束倒计时 */
    private getRemainTime(): number {
        let activeID = CDShop.getData(this.curShopID).activityType;
        if (!activeID || activeID == 0) {
            return 0;
        }
        const status = SDActivity.getOpenStatus(MyServer.sdPlayer, activeID);
        let endTime = status.endTime;
        let remainTime = endTime - ITimer.getServerTime();
        return remainTime / 1000;
    }

}

