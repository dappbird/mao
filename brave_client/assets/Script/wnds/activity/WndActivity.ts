import AndroidNativeAds from "../../adapter/AndroidNativeAds";
import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { CDBuyTimeLimit } from "../../data/excel/CDBuyTimeLimit";
import { CDItem } from "../../data/excel/CDItem";
import { CDMission } from "../../data/excel/CDMission";
import { CDShop } from "../../data/excel/CDShop";
import { CDShopGood } from "../../data/excel/CDShopGood";
import { MyServer } from "../../data/MyServer";
import { SDMission } from "../../data/server/SDMission";
import { SDShop } from "../../data/server/SDShop";
import { E_Mission, Mission } from "../../data/struct/Mission";
import { ShopManager } from "../../data/struct/ShopManager";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { RewardScrollViewShow } from "../com/layers/RewardScrollViewShow";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { E_SHOP_TYPE } from "../shop/WndShop";

import { E_AccitityShopType } from "./E_AccitityShopType";
import { WndActivityTool } from "./WndActivityTool";

/**商城 */
export class WndActivity extends PrefabUIWnd {

    /**当前选择的商城类型 */
    private curShopType: E_SHOP_TYPE;

    /**观看视频中 */
    private witching: boolean;
    pageCtrl: PageViewCtrl;
    pagePre: cc.Node;

    /**初始化 */
    public init(shopType: E_SHOP_TYPE): void {
        this.curShopType = shopType;
        this.fullScreen = true;
        this.witching = false;
        this.loadUIPrefab('activity/activityView')

    }
    /**
* 通用物品框
* @param cell 
*/
    private getCellInComItem(cell: cc.Node): cc.Node {
        return cell.children[0];
    }


    /**UI初始化 */
    protected initPrefabUI() {
        //通用上层
        CommonTop2Layer.init(this.prefabUINode);
        let backBtn = NodeUtils.getChildByName(this.prefabUINode, 'btnBack');
        Button.addDefaultListener(backBtn, () => {
            this.close();
        })
        this.initBottonBtns();
        this.pagePre = NodeUtils.getChildByName(this.prefabUINode, 'pagePre');
        let pagesNum = NodeUtils.getChildByName(this.pagePre, 'pagesNum');
        //自动更新翻页属性
        let pageRoot = NodeUtils.getChildByName(this.prefabUINode, 'page_view_root');
        let pv = pageRoot.getComponentInChildren(cc.PageView);
        ITimer.frameLoop(1, pv, () => {
            const idx = pv.getCurrentPageIndex() + 1;
            pagesNum.getComponent(cc.Label).string = idx + '/' + pv.getPages().length;
        });
        //累计观看视频描述
        {
            //物品
            let viewConfig = { rowColSize: 1, cellDx: 20, paddingTopRatio: 0, autoInMiddle: true };
            let missions: CDMission[] = []
            WndActivityTool.getMissionTask(missions);
            let curRunMission = WndActivityTool.getCurRunMissionTask(missions);
            if (!curRunMission) {
                curRunMission = missions[missions.length - 1];
            }
            let huodong_diban_02 = NodeUtils.getChildByName(this.prefabUINode, 'huodong_diban_02');
            let inner_view_item = NodeUtils.getChildByName(this.prefabUINode, 'inner_view_item');
            let scroll_view_root = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
            let des = NodeUtils.getChildByName(this.prefabUINode, 'des');
            let updateTime = NodeUtils.getChildByName(huodong_diban_02, 'updateTime');
            let progress_bg = NodeUtils.getChildByName(huodong_diban_02, 'progress_bg');
            let progress_bar = NodeUtils.getChildByName(progress_bg, 'progress_bar');
            let stateStr = NodeUtils.getChildByName(huodong_diban_02, 'state');
            let clickNode = NodeUtils.getChildByName(huodong_diban_02, 'clickNode');
            Button.addDefaultListener(clickNode, () => {
                IAsync.on(Proto.reqMissionGetReward(curRunMission.id), clickNode, (code: number, drop: string) => {
                    if (code > 0) {
                        switch (code) {
                            case 1:
                                SuspendTip.add('不可重复领取奖励');
                                break;

                            case 2:
                                SuspendTip.add('任务未开启，领取奖励失败');
                                break;

                            case 3:
                                SuspendTip.add('任务未完成，领取奖励失败');
                                break;

                            default:
                                break;
                        }
                    }
                    else if (code === 0) {
                        WndGetReward.open(drop);
                    }
                });
            })


            RewardScrollViewShow.init(curRunMission.reward, scroll_view_root, inner_view_item, this.getCellInComItem, viewConfig);
            updateTime.getComponent(cc.Label).string = LanguageUtils.getV(2202)
            //进度
            let maxwitch = progress_bg.width - 5;
            let update = () => {
                let curRunMission = WndActivityTool.getCurRunMissionTask(missions);
                if (!curRunMission) {
                    curRunMission = missions[missions.length - 1];
                }
                const progress: number[] = [];
                const nowTime = ITimer.getServerTime();
                SDMission.getMissionProgress(MyServer.sdPlayer, curRunMission, nowTime, progress);
                let maxNum = progress[1];
                let iscomp = SDMission.isMissionComplete(MyServer.sdPlayer, curRunMission.id, nowTime);
                let getted = SDMission.isRewardGetted(MyServer.sdPlayer, curRunMission.id);
                let curNum = progress[0];
                let parent = ((curNum / maxNum) * maxwitch) / maxwitch;
                progress_bar.width = Math.min(Math.floor(parent * maxwitch), maxwitch);
                let taskName = LanguageUtils.getV(curRunMission.desc).replace('%s', progress[1].toString());
                des.getComponent(cc.Label).string = taskName;
                clickNode.active = iscomp && !getted;
                if (!iscomp) {
                    stateStr.getComponent(cc.Label).string = LanguageUtils.getV(1108);
                } else if (iscomp && !getted) {
                    stateStr.getComponent(cc.Label).string = LanguageUtils.getV(604);
                } else if (iscomp && getted) {
                    stateStr.getComponent(cc.Label).string = LanguageUtils.getV(911);
                } else {
                    stateStr.active = false;
                }

            }
            update();

            IAsync.on(Mission.EVENT_ID, this, update);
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
                let name = LanguageUtils.getV(shopDts[i].name);
                shopIds.push(shopDts[i].id);
                names.push(name);
            }
        }
    }

    private initBottonBtns() {
        const item = NodeUtils.getChildByName(this.prefabUINode, 'btnItems');
        const layout = NodeUtils.getChildByName(this.prefabUINode, 'btnlayout');

        const shopIds = [];
        const names = [];
        this.setOpenShopList(shopIds, names);
        let len = names.length;
        //更新按钮状态
        let changeBtnState = (type: E_AccitityShopType) => {
            let chids = layout.children;
            for (let i = 0; i < chids.length; ++i) {
                let sel = NodeUtils.getChildByName(chids[i], 'sel');
                let normal = NodeUtils.getChildByName(chids[i], 'normal');
                let selWord = NodeUtils.getChildByName(sel, 'word');
                let normalWord = NodeUtils.getChildByName(normal, 'word');
                sel.active = type == i;
                normal.active = type !== i;
                normalWord.getComponent(cc.Label).string = names[i];
                selWord.getComponent(cc.Label).string = names[i];


            }
        }
        for (let i = 0; i < len; ++i) {
            let nd = NodeUtils.instantiate(item);
            nd.active = true;
            nd.parent = layout;
            changeBtnState(E_AccitityShopType.MovieGift);
        }

        this.createView(shopIds[0]);
    }

    /**初始化商店列表 
  * 
  * @param shopid 商店类型
  * @returns 
  */
    private createView(shopid: number) {
        let pageRoot = NodeUtils.getChildByName(this.prefabUINode, 'page_view_root');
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
                cellDx: 20
            }
        );
        this.getTypeIdList(typeList, idList, shopid);
        //更新总量
        this.pageCtrl.resetCapacity(idList.length);

        //商店更新
        IAsync.on(ShopManager.EVENT_ID, pageRoot, () => {
            typeList.length = 0;
            idList.length = 0;
            this.getTypeIdList(typeList, idList, shopid);
            this.pageCtrl.resetCapacity(idList.length);
            this.pageCtrl.updateAll();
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
        let shopItemDt = CDItem.getData(shopitemID) ? CDItem.getData(shopitemID) : CDItem.getData(1111523);   //CDItem.getData(1111523); 
        //标题
        let title = NodeUtils.getChildByName(cell, 'item_title');
        title.getComponent(cc.Label).string = LanguageUtils.getV(shopItemDt.name);
        //观看视频
        let useItemID = curGoodDt.costItemId; //消耗道具ID
        let use_num = NodeUtils.getChildByName(cell, 'use_num');
        use_num.getComponent(cc.Label).string = LanguageUtils.getV(1618);
        //商品信息
        let buyIcon = NodeUtils.getChildByName(cell, E_UIConfig.ComItemPrefabName);
        ComItemNodeUtils.updateInfo(shopItemDt.itemType, shopItemDt.id, buyIcon, undefined, 0, false, true, curGoodDt.itemNum);
        let lv = buyIcon.getChildByName('lv1');
        //显示获得的装备等级
        lv.active = shopItemDt.itemType === E_ItemType.Equip;
        if (lv.active) {
            lv.getComponent(cc.Label).string = 'lv.' + shopDt.getItem(id).equipLevel.toString();
        }

        //推荐角标
        let tuijian_ui = NodeUtils.getChildByName(cell, 'tuijian_ui');
        tuijian_ui.active = curGoodDt.showCorner > 0;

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
        let clickNode = NodeUtils.getChildByName(cell, 'shop_shuzidi');
        Button.removeDefaultListener(clickNode);
        Button.addDefaultListener(clickNode, (e) => {
            if (this.witching) {
                return;
            }
            let startTime = ITimer.getServerTime();
            this.reqMovie(startTime, 0, () => {
                this.witching = true;
                let fail = () => {
                    SuspendTip.add('观看广告失败,请重试.')
                    this.witching = false;
                }
                let success = () => {
                    ITimer.frameOnce(30, this, () => {
                        let checkOnline = () => {
                            let isOnline = MyServer.isOnLine;
                            if (isOnline) {
                                ITimer.clear(this, checkOnline);
                                let endTime = ITimer.getServerTime();
                                this.reqMovie(startTime, endTime, (code: number) => {
                                    if (0 === code) {
                                        this.goBuy(type, id, 1);
                                    }
                                    this.witching = false;
                                })
                            }
                        }
                        ITimer.frameLoop(1, this, checkOnline);
                    })
                }
                AndroidNativeAds.showRewardVideoAd({ success, fail })
            });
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

    /**请求看广告 */
    private reqMovie(startTime: number, endTime: number, cb?) {
        IAsync.on(Proto.reqWatchAD(startTime, endTime), this, (code: number) => {
            if (cb) {
                cb(code);
            }
            return true;
        });
    }


}