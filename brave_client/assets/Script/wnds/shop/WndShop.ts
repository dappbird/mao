import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import { CDBuyTimeLimit } from "../../data/excel/CDBuyTimeLimit";
import { CDItem } from "../../data/excel/CDItem";
import { CDMission } from "../../data/excel/CDMission";
import { CDShop } from "../../data/excel/CDShop";
import { CDShopEquipmentPrice } from "../../data/excel/CDShopEquipmentPrice";
import { CDShopGood } from "../../data/excel/CDShopGood";
import { CEBuyTimes } from "../../data/excel_extend/CEBuyTimes";
import { MyServer } from "../../data/MyServer";
import { SDMission } from "../../data/server/SDMission";
import { SDShop } from "../../data/server/SDShop";
import { ShopManager } from "../../data/struct/ShopManager";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import ViewTabBtns from "../com/ViewTabBtns";
import { WndGetReward } from "../com/WndGetReward";
import { WndRuleTips } from "../com/WndRuleTips";
import { WndIconUtils } from "../utils/WndIconUtils";
import { shopTool } from "./shopTool";
import { WndShopConfirm } from "./WndShopConfirm";
export const enum E_SHOP_TYPE {
    /**未定义 */
    None,
    /**集市 */
    Market,
    /**流浪商人 */
    WanderingMerchant,
    /**竞技场 */
    ARENA,
    /**随机事件神秘商人 */
    Mystery,
    /**观影阁 */
    movieShop,
    /**枚举数量 */
    EnumCount
}

/**商城 */
export class WndShop extends PrefabUIWnd {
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
    /**商店类型 */
    curShopType: number;
    /**商店刷新按钮 */
    btnRefresh: cc.Node;
    /**当前商店ID */
    curShopID: number;
    /** 指定标签页索引*/
    initShopIDTag: E_ShopId;


    public constructor() {
        super();
        this.fullScreen = true;
    }

    /**初始化 */
    public init(shopType: E_SHOP_TYPE, shopID?: E_ShopId): void {
        this.curShopType = shopType;
        this.curShopID = null;
        this.initShopIDTag = shopID;
        this.loadUIPrefab('shop/shop')
    }

    /**UI初始化 */
    protected initPrefabUI() {
        this.initUI();
    }

    /**获取标签页商店数据
     * 
     * @param shopIds 
     * @param names 
     */
    private setOpenShopList(shopIds: number[], names: string[]) {
        let shopDts = CDShop.datas.getValues();
        for (let i = 0; i < shopDts.length; ++i) {
            let id = shopDts[i].id;
            let isOpen = SDShop.checkShopOpenStatus(MyServer.sdPlayer, id);
            if (isOpen == 0 && shopDts[i].type == this.curShopType) {
                let name = LanguageUtils.getV(shopDts[i].title);
                shopIds.push(shopDts[i].id);
                names.push(name);
            }
        }
    }

    /**初始化UI */
    private initUI() {
        //通用上层
        CommonTop2Layer.init(this.prefabUINode);
        //返回按钮
        let backBtn = NodeUtils.getChildByName(this.prefabUINode, 'btnBack');
        Button.addDefaultListener(backBtn, () => {
            this.close();
        })

        //刷新次数
        {
            this.refreshNumsLb = NodeUtils.getChildByName(this.prefabUINode, 'lab_shuaTime');
            //使用道具刷新节点
            this.refreshItemNode = NodeUtils.getChildByName(this.prefabUINode, 'refreshItemNode');
        }
        //刷新按钮
        {
            this.btnRefresh = NodeUtils.getChildByName(this.prefabUINode, 'button_c');
            NodeUtils.getChildByName(this.prefabUINode, 'lab_shuaxin').getComponent(cc.Label).string = LanguageUtils.getV(5200402);
            Button.addDefaultListener(this.btnRefresh, () => {
                let isRefreshShop = shopTool.isRefreshShop(this.curShopID);
                if (isRefreshShop) {
                    this.reqRefresh();
                }
            })
        }
        //说明
        {
            const btn = NodeUtils.getChildByName(this.prefabUINode, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700016));
            });
        }


        //页面切换按钮
        {
            let view_tab_btns = NodeUtils.getChildByName(this.prefabUINode, 'view_tab_btns');

            const shopIds = [];
            const names = [];
            this.setOpenShopList(shopIds, names);
            /**当前打开标签也索引 */
            let curOpenTagIdx = 0;
            if (this.initShopIDTag) {
                let posIdx = shopIds.indexOf(this.initShopIDTag);
                curOpenTagIdx = posIdx >= 0 ? posIdx : 0;
            }
            let vietabCom = view_tab_btns.getComponent(ViewTabBtns);
            vietabCom.defSel = curOpenTagIdx;
            this.tabBtnEventName = ComViewTabBtns.init(
                view_tab_btns,
                names,
                //  [608, 609]
            );
            //切换
            this.pagePre = NodeUtils.getChildByName(this.prefabUINode, 'pagePre');
            //监听点击切换
            IAsync.on(this.tabBtnEventName, this, (idx: number) => {
                /**当前商店ID */
                let curIds = shopIds[idx];
                this.curShopID = curIds;
                if (!this.pageViews[idx]) {
                    this.createView(curIds, idx);
                }

                for (let i = 0; i < shopIds.length; i++) {
                    if (this.pageViews && this.pageViews[i]) {
                        this.pageViews[i].active = idx === i;
                    }
                }
                let pagesNum = NodeUtils.getChildByName(this.pagePre, 'pagesNum');
                //自动更新翻页属性
                let pv = this.pageViews[idx].getComponentInChildren(cc.PageView);
                ITimer.frameLoop(1, pv, () => {
                    const idx = pv.getCurrentPageIndex() + 1;
                    pagesNum.getComponent(cc.Label).string = idx + '/' + pv.getPages().length;
                });
                this.updateBtnRefreshState(curIds);
                this.updateReflshLb(curIds);
                let shop_banner = NodeUtils.getChildByName(this.prefabUINode, 'shop_banner');
                //横幅
                let resRoot = 'images/shop/';
                if (curIds === E_ShopId.Integral) {
                    Loader.loadDynamicSprite(shop_banner, resRoot + 'arena_shop_jifen');
                } else if (curIds === E_ShopId.PurchaseLimit) {
                    Loader.loadDynamicSprite(shop_banner, resRoot + 'arena_shop_xianshi');
                } else {
                    Loader.loadDynamicSprite(shop_banner, resRoot + 'shop_banner');
                }
            });
            IAsync.dispatch(this.tabBtnEventName, curOpenTagIdx);
            IAsync.on(ShopManager.EVENT_ID, this, () => {
                this.updateReflshLb(this.curShopID);
            });
        }

        //自动更新时间
        {
            const word = NodeUtils.getChildByName(this.prefabUINode, 'lab_time').getComponent(cc.Label);
            const update = () => {
                let countTime = SDShop.getShopRefreshCountDown(MyServer.sdPlayer, this.curShopType, ITimer.getServerTime());
                word.string = '刷新时间:' + TimerUtils.getTimeDesc(countTime, 1);
            };
            update();
            ITimer.frameLoop(1, word.node, update);
        }
        /**积分币显示 */
        {
            let root = NodeUtils.getChildByName(this.prefabUINode, 'jifenRoot')
            let isShow = this.curShopType === E_SHOP_TYPE.ARENA;
            root.active = isShow;
            if (isShow) {
                let sp = NodeUtils.getChildByName(root, 'sp');
                let num = NodeUtils.getChildByName(root, 'num');
                Loader.loadDynamicSprite(sp, WndIconUtils.getItemIconUrl(1010007));
                num.getComponent(cc.Label).string = '' + MyServer.sdPlayer.getItemNum(1010007);
            }
        }
    }


    /**
     * 刷新按钮状态
     */
    private updateBtnRefreshState(shopType: number) {
        let shopDt = CDShop.getData(shopType);
        this.btnRefresh.active = shopDt.goodsNum > 0;
    }

    /**
     * 发送刷新请求
     */
    reqRefresh() {
        IAsync.on(Proto.reqShopRefresh(this.curShopID), this, (code: number) => {
            if (0 === code) {
                // this.updateReflshLb(this.curShopType);
            }
            return true;
        });
    }

    /**获取新的翻页节点 */
    private getNewViewRoot(pageVecIdx: number): cc.Node {
        let pageViewRoot = NodeUtils.getChildByName(this.prefabUINode, 'page_view_root');
        let pageRoot = NodeUtils.instantiate(pageViewRoot);
        pageViewRoot.parent.addChild(pageRoot);
        this.pageViews[pageVecIdx] = pageRoot;
        return pageRoot;
    }

    /**商城刷新按钮刷新次数
     * 
     * @param shopID 商店ID
     */
    private updateReflshLb(shopID: number) {
        if (!this.btnRefresh.active) {
            return;
        }
        const nowTime = ITimer.getServerTime();
        let shopConfig = CDShop.getData(shopID);
        let shopDt = SDShop.getShopByConfigId(MyServer.sdPlayer, shopID, true);

        //最大刷新次数--0无次数
        let maxNum = shopConfig.refreshMaxNum;
        //剩余免费次数
        let residue = SDShop.getRefreshFreeNum(MyServer.sdPlayer, shopID, nowTime);
        this.refreshNumsLb.active = residue > 0;
        this.refreshNumsLb.getComponent(cc.Label).string = residue + '/' + maxNum;

        //道具刷新消耗值
        const costItemNum = CEBuyTimes.getShopRefreshCostNum(shopDt.costRefreshUse);
        this.refreshItemNode.active = (residue <= 0 && costItemNum > 0);
        if (this.refreshItemNode.active) {
            let useItemID = shopConfig.refreshItemId;
            let useItemPath = WndIconUtils.getItemIconUrl(useItemID);
            let useItemSp = this.refreshItemNode.getChildByName('refreshItem_sp');
            let refreshItem_lb = this.refreshItemNode.getChildByName('refreshItem_lb');
            refreshItem_lb.getComponent(cc.Label).string = costItemNum.toString();
            Loader.loadDynamicSprite(useItemSp, useItemPath);
        } else {
            this.refreshNumsLb.active = true;
        }

    }

    /**初始化商店列表 
     * 
     * @param shopid 商店类型
     *  @param pageVecIdx 容器索引
     * @returns 
     */
    private createView(shopid: number, pageVecIdx: number) {
        let pageRoot = this.getNewViewRoot(pageVecIdx);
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
                cellDx: 1
                //  pageRowCount: 3,
                //pageColCount: 3
            }
        );
        this.getTypeIdList(typeList, idList, shopid);
        //更新总量
        this.pageCtrl.resetCapacity(idList.length);
        let left = NodeUtils.getChildByName(this.pagePre, 'left');
        let right = NodeUtils.getChildByName(this.pagePre, 'right');
        PageViewUtils.setCtrl(this.pageViews[pageVecIdx], left, right);

        //商店更新
        IAsync.on(ShopManager.EVENT_ID, pageRoot, () => {
            ITimer.frameOnce(15, pageRoot, () => {
                typeList.length = 0;
                idList.length = 0;
                this.getTypeIdList(typeList, idList, shopid);
                this.pageCtrl.resetCapacity(idList.length);
                this.pageCtrl.updateAll();
            })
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
        let curShopItemData = shopDt.getItem(id);
        if (!curShopItemData || !shopDt || !cc.isValid(cell)) {
            return;
        }
        /**配置 */
        let curGoodConfig = CDShopGood.getData(id) || CDShopGood.getData(1001);
        /**商品ID */
        let shopitemID = curGoodConfig.itemId;
        /**商品数据 */
        let shopItemDt = CDItem.getData(shopitemID) ? CDItem.getData(shopitemID) : CDItem.getData(1111523);   //CDItem.getData(1111523); 
        //标题
        let title = NodeUtils.getChildByName(cell, 'item_title');
        title.getComponent(cc.Label).string = LanguageUtils.getV(shopItemDt.name);
        //消耗道具图标
        let use_icon = NodeUtils.getChildByName(cell, 'use_icon');
        let useItemID = curGoodConfig.costItemId; //消耗道具ID
        let useItemDt = CDItem.getData(useItemID) || CDItem.getData(1010004);
        let iconUrl = WndIconUtils.getItemIconUrl(useItemDt);
        Loader.loadDynamicSprite(use_icon, iconUrl);
        //商品信息
        let buyIcon = NodeUtils.getChildByName(cell, E_UIConfig.ComItemPrefabName);
        ComItemNodeUtils.updateInfo(shopItemDt.itemType, shopItemDt.id, buyIcon, undefined, 0, false, true, curGoodConfig.itemNum);
        let lv = buyIcon.getChildByName('lv1');
        //显示获得的装备等级
        lv.active = shopItemDt.itemType === E_ItemType.Equip;
        if (lv.active) {
            lv.getComponent(cc.Label).string = 'lv.' + curShopItemData.equipLevel.toString();
        }
        //当前价格
        let use_num = NodeUtils.getChildByName(cell, 'use_num');
        let discountsNum = curGoodConfig.discountsNum;
        let useItemNum = curGoodConfig.costItemNum;
        let curCost = Math.round(curGoodConfig.discountsCorner > 0 ? useItemNum * (100 - discountsNum) / 100 : useItemNum);
        if (shopItemDt.itemType === E_ItemType.Equip) {
            let pa = CDShopEquipmentPrice.getData(curShopItemData.equipLevel).priceAdd;
            curCost = Math.round(curCost * pa / 100);
        }
        use_num.getComponent(cc.Label).string = StringUtils.getBigNumberShow(curCost.toString());

        //折扣
        let zhekou = NodeUtils.getChildByName(cell, 'zhekouNum');
        let shop_zhekou = NodeUtils.getChildByName(cell, 'shop_zhekou');
        zhekou.getComponent(cc.Label).string = LanguageUtils.getV(5200403).replace('%s', discountsNum.toString())
        shop_zhekou.active = curGoodConfig.discountsCorner > 0;

        //原价
        let original_num = NodeUtils.getChildByName(cell, 'original_num');
        let original = useItemNum;
        if (shopItemDt.itemType === E_ItemType.Equip) {
            let pa = CDShopEquipmentPrice.getData(curShopItemData.equipLevel).priceAdd;
            original = Math.round(useItemNum * pa / 100);
        }
        original_num.getComponent(cc.Label).string = '原价:' + StringUtils.getBigNumberShow(original);
        original_num.active = curGoodConfig.showNum > 0;

        //推荐角标
        let tuijian_ui = NodeUtils.getChildByName(cell, 'tuijian_ui');
        tuijian_ui.active = curGoodConfig.showCorner > 0;

        //剩余购买次数
        let limitNum = 0; //限购次数
        let limitID = curGoodConfig.limitId;
        if (limitID > 0) {
            limitNum = CDBuyTimeLimit.getData(limitID).times || 1;
        } else {
            limitNum = 1;
        }
        let alBuyNum = shopDt.getItem(id).buyTimes; //已购买次数
        let surplus = NodeUtils.getChildByName(cell, 'surplusNum');
        let saled_sp = NodeUtils.getChildByName(cell, 'saled_sp');
        let saled_mask = NodeUtils.getChildByName(cell, 'saled_mask');
        /**任务ID */
        let missionID = curGoodConfig.missonID;
        let isTaskcomp = true;
        if (missionID > 0) {
            let missionDt = CDMission.getData(missionID);
            const nowTime = ITimer.getServerTime();
            const iscomp = SDMission.isMissionComplete(MyServer.sdPlayer, missionDt.id, nowTime);
            let limit_shop_lock = NodeUtils.getChildByName(cell, 'limit_shop_lock');
            let mission_lb = NodeUtils.getChildByName(cell, 'mission_lb');
            isTaskcomp = iscomp;
            limit_shop_lock.active = !iscomp;
            if (limit_shop_lock.active) {
                mission_lb.getComponent(cc.RichText).string = shopTool.getReqContent(MyServer.sdPlayer, missionID);
            }
        }
        let surplusNum = limitNum - alBuyNum;
        surplus.getComponent(cc.Label).string = '剩余次数:' + surplusNum;
        surplus.active = surplusNum > 0;
        saled_sp.active = surplusNum <= 0;
        saled_mask.active = surplusNum <= 0 || !isTaskcomp;
        //点击购买
        let clickNode = NodeUtils.getChildByName(cell, 'shop_shuzidi');


        Button.removeDefaultListener(clickNode);
        Button.addDefaultListener(clickNode, (e) => {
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
     *  @param shopId 商店ID
     */
    private getTypeIdList(typeList: number[], idList: number[], shopId: number) {
        let shopDt = SDShop.getShopByConfigId(MyServer.sdPlayer, shopId, true);
        if (!shopDt) {
            SuspendTip.add('服务器下发列表数据为空');
            return;
        }
        let shopKeys = shopDt.getItemKeys();
        for (let i = 0; i < shopKeys.length; ++i) {
            idList.push(shopKeys[i]);
            typeList.push(shopId);
        }
    }

}

