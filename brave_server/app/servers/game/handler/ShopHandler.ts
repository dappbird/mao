import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDShop } from "../../../data/excel/CDShop";
import { CDShopGood } from "../../../data/excel/CDShopGood";
import { CEBuyTimes } from "../../../data/excel_extend/CEBuyTimes";
import { CEDrop } from "../../../data/excel_extend/CEDrop";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDItem } from "../../../data/server/SDItem";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDShop } from "../../../data/server/SDShop";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new ShopHandler(app);
}


/**
 * 商城
 */
export class ShopHandler {
    constructor(private app: Application) {
    }


    /**
     * 更新
     * @param msg 
     * @param session 
     * @returns 
     */
    public async update(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            SDShop.updateAll(this.app, player, ITimer.getServerTime());
            return {
                c: 0
            };
        });
    }


    /**
     * 刷新
     * @param msg 
     * @param session 
     * @returns 
     */
    public async refresh(msg: any, session: BackendSession) {

        const shopId: number = msg.shop_id;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const nowTime = ITimer.getServerTime();
            SDShop.updateAll(this.app, player, nowTime);

            //不存在商店
            const shop = SDShop.getShopByConfigId(player, shopId, true);
            if (!shop) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ShopNotExist,
                    i: shopId
                });
            }

            //预处理
            let r = SDShop.checkRefreshShopStatus(player, shopId, false, false, nowTime);
            if (0 !== r) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: r,
                    i: shopId
                });
            }

            const shopConfig = CDShop.getData(shopId);

            if (shop.freeRefreshUse < shopConfig.initFreeRefreshNum + shop.freeRefreshAutoAdd) {
                //免费刷新
                if (shopConfig.freeRefreshTime > 0
                    && shopConfig.refreshMaxNum > 0
                    && shopConfig.initFreeRefreshNum + shop.freeRefreshAutoAdd >= shopConfig.refreshMaxNum + shop.freeRefreshUse) {
                    shop.freeRefreshAutoAddStartTime = nowTime;
                }
                shop.freeRefreshUse++;
            }
            else {
                //消耗刷新
                const costItemNum = CEBuyTimes.getShopRefreshCostNum(shop.costRefreshUse);
                if (costItemNum < 0) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ShopRefreshMax,        //达到刷新上限
                        i: shopId
                    });
                }

                if (costItemNum > 0) {
                    const costItemID = shopConfig.refreshItemId;
                    const count = player.getItemNum(costItemID);
                    if (count < costItemNum) {
                        return ExceptionUtils.addMsgErrorInfo({         //道具不足
                            c: E_MsgCode.ItemNotEnough,
                            i: costItemID,
                            have: count,
                            need: costItemNum
                        });
                    }
                    //扣除消耗
                    SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
                }

                //保存
                shop.costRefreshUse++;
            }

            //执行刷新操作
            r = SDShop.checkRefreshShopStatus(player, shopConfig, false, true, nowTime);
            if (0 !== r) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: r,
                    i: shopId
                });
            }

            //刷新成功
            return {
                c: 0
            };
        });
    }


    /**
     * 购买
     * @param msg 
     * @param session 
     * @returns 
     */
    public async buy(msg: any, session: BackendSession) {

        const shopId: number = msg.shop_id;
        const goodId: number = msg.good_id;
        const buyTimes: number = msg.times;

        if (buyTimes < 1) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.ShopBuyTimesError,
                i: goodId
            });
        }

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const config = CDShopGood.getData(goodId);

            //不存在商品
            if (!config) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ShopGoodConfigNotFind,
                    i: goodId
                });
            }

            const nowTime = ITimer.getServerTime();

            //更新
            SDShop.updateAll(this.app, player, nowTime);

            //不存在商店
            const shop = SDShop.getShopByConfigId(player, shopId, true);
            if (!shop) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ShopNotExist,
                    i: shopId
                });
            }

            //商店中没有在售物品
            const shopItem = shop.getItem(goodId);
            if (!shopItem) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ShopNotSellGood,
                    i: goodId
                });
            }

            //批量购买不能批量的商品
            if (buyTimes > 1 && config.bulkBuy === 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ShopBuyTimesError,
                    i: goodId
                });
            }

            //其他原因
            const status = SDShop.checkShopGoodCanSellStatus(player, shopId, config, buyTimes, true, nowTime);
            if (status !== 0) {
                if (status === E_MsgCode.ItemNotEnough) {
                    const ps = SDShop.shopGoodCannotSellParam;
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemNotEnough,
                        i: ps[0],
                        have: ps[1],
                        need: ps[2]
                    });
                }
                else {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: status,
                        i: goodId,
                        error_id: SDShop.shopGoodCannotSellParam
                    });
                }
            }

            //成功购买了
            let dropInfo: string = null;
            {
                shopItem.buyTimes += buyTimes;

                //消耗道具
                if (config.costItemId !== 0) {
                    SDItem.updateItemNum(player, config.costItemId, -config.costItemNum * buyTimes, nowTime);
                }
                if (config.costItemId_2 !== 0) {
                    SDItem.updateItemNum(player, config.costItemId_2, -config.costItemNum_2 * buyTimes, nowTime);
                }

                const drop = SDDrop.create();

                //掉落
                if (config.drop > 0) {
                    const dropList = CEDrop.getDropConfigListByGroupId(player, config.drop, buyTimes);
                    SDDrop.processDrop(player, dropList, drop);
                }
                else {
                    for (let n = 0; n < buyTimes; n++) {
                        const lv = SDShop.getShopEquipLevel(player);
                        SDDrop.addDropCell(player, drop, config.itemType, config.itemId, config.itemNum, lv);
                    }
                }

                dropInfo = SDDrop.giveDropToPlayer(player, drop);
            }

            //统计次数
            SDShop.addSell(player, goodId, buyTimes);

            return {
                c: 0,
                drop: dropInfo
            };
        });
    }
}