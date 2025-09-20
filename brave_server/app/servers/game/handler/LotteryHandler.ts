import { Application, BackendSession, getLogger } from "pinus";
import { Random } from "../../../api/math/Random";
import { SortUtils } from "../../../api/math/SortUtils";
import { ITimer } from "../../../api/timer/ITimer";
import { E_ChatChannel } from "../../../data/defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../../../data/defs/chat/E_ChatParamNum";
import { E_ChatParamStr } from "../../../data/defs/chat/E_ChatParamStr";
import { E_ChatSenderType } from "../../../data/defs/chat/E_ChatSenderType";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_LotteryType } from "../../../data/defs/lottery/E_LotteryType";
import { E_MissionEventType } from "../../../data/defs/mission/E_MissionEventType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDLotteryBase } from "../../../data/excel/CDLotteryBase";
import { CDLotteryDrop } from "../../../data/excel/CDLotteryDrop";
import { CEDrop } from "../../../data/excel_extend/CEDrop";
import { SDActivity } from "../../../data/server/SDActivity";
import { CHAT_RETURN_MSG_FLAG, SDChat } from "../../../data/server/SDChat";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDFuction } from "../../../data/server/SDFuction";
import { SDItem } from "../../../data/server/SDItem";
import { MAX_LOTTERY_TIMES, SDLottery } from "../../../data/server/SDLottery";
import { SDMission } from "../../../data/server/SDMission";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new LotteryHandler(app);
}


/**
 * 招募
 */
export class LotteryHandler {
    constructor(private app: Application) {
    }



    /**
    * 更新信息
    * @param msg 
    * @param session 
    * @returns 
    */
    public async update(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            SDLottery.updateInfo(player);
            return {
                c: 0
            };
        });
    }


    /**
     * 抽奖
     * @param msg 
     * @param session 
     * @returns 
     */
    public async lottery(msg: any, session: BackendSession) {
        const playTimes: number = msg.times;
        const id: number = msg.id;
        const cost_info: number[] = msg.cost_info;

        //配置信息
        const baseConfig = CDLotteryBase.getData(id);
        if (!baseConfig) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.LotteryBaseConfigNotFind,
                i: id
            });
        }

        //消耗信息
        if ((playTimes !== 1 && playTimes !== MAX_LOTTERY_TIMES)
            || !cost_info
            || cost_info.length !== 3
            || cost_info[0] !== baseConfig.costType
            || cost_info[1] !== baseConfig.costItem) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.ParamError,
                info: cost_info
            });
        }

        //
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            const now = ITimer.getServerTime();
            SDLottery.updateInfo(player, now);

            //免费次数与限制次数
            {
                const cost = SDLottery.getCostItemNum(player, baseConfig, playTimes);
                if (cost !== cost_info[2]) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ParamError,
                        info: cost_info
                    });
                }

                const useTimes = player.lottery.getLotteryTimesDaily(baseConfig.id);
                if (baseConfig.limitid > 0
                    && useTimes + playTimes > baseConfig.limitid) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.LotteryTimesNotEnough,
                        info: cost_info,
                        limit: baseConfig.limitid
                    });
                }
            }

            //解锁id
            if (baseConfig.unlockid > 0 && !SDFuction.isUnlock(player, baseConfig.unlockid)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.FuctionLocked,
                    i: baseConfig.activityID
                });
            }

            //活动
            if (baseConfig.activityID > 0 && !SDActivity.isOpen(player, baseConfig.activityID)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ActiveUnOpen,
                    i: baseConfig.activityID
                });
            }

            //等级限制
            if (baseConfig.level > 0 && player.playerInfo.level < baseConfig.level) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PlayerLevelUnFit,
                    i: baseConfig.level
                });
            }

            //道具不足
            const itemNum = player.getItemNum(cost_info[1]);
            if (itemNum < cost_info[2]) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,
                    i: cost_info[1],
                    have: itemNum,
                    need: cost_info[2]
                });
            }

            const nowTime = ITimer.getServerTime();

            //消耗道具
            SDItem.updateItemNum(player, cost_info[1], -cost_info[2], nowTime);
            {
                const oldTimes = player.lottery.getLotteryTimesDaily(id);
                player.lottery.putLotteryTimesDaily(id, oldTimes + playTimes);
                if (0 === player.lottery.getLotteryTime(id)) {
                    player.lottery.putLotteryTime(id, now);
                }
            }

            //开始掉落
            const drop = SDDrop.create();
            const lottery = player.lottery;
            const ownPetIdList = player.petManager.getOwnedList();
            const oldPetLen = ownPetIdList.length;
            const returnDropIdList: number[] = [];

            //执行
            for (let i = 0; i < playTimes; i++) {

                //掉落配置
                const baseIndex = lottery.getBaseIndex(baseConfig.id) || 1;
                let lotteryDropId = baseConfig.id * 100 + baseIndex;
                let lotteryDropConfig = CDLotteryDrop.getData(lotteryDropId);

                if (!lotteryDropConfig) {
                    getLogger('excel').error('CDLotteryDrop can not find, id = ' + lotteryDropId + '.');
                    lotteryDropId = baseConfig.id * 100 + 1;
                    lotteryDropConfig = CDLotteryDrop.getData(lotteryDropId);
                    if (!lotteryDropConfig) {
                        return ExceptionUtils.addMsgErrorInfo({
                            c: E_MsgCode.LotteryDropConfigNotFind,
                            i: lotteryDropId
                        });
                    }
                }

                const dropSet = lotteryDropConfig.dropSet;
                const dropSetLength = dropSet.length;
                if (0 === dropSetLength) {
                    getLogger('excel').error('CDLotteryDrop dropSet length = 0, id = ' + lotteryDropId + '.');
                    continue;
                }

                //随机
                const dropCount = lottery.getDropCount(lotteryDropId);
                const dropIdList: number[] = [];
                {
                    for (let i = 0; i < dropSetLength; i++) {
                        dropIdList.push(dropSet[i]);
                    }

                    let randomSeed = 0;
                    if (0 === dropCount) {
                        randomSeed = ITimer.getServerTime() % E_TimeConfig.Day;
                        lottery.putRandomSeed(lotteryDropId, randomSeed);
                    }
                    else {
                        randomSeed = lottery.getRandomSeed(lotteryDropId);
                    }
                    const rand = Random.publicRandom.setSeed(randomSeed);
                    SortUtils.shuffle(dropIdList, rand);
                }

                //掉落
                const selDropId = dropIdList[dropCount];
                returnDropIdList.push(selDropId);

                const dropList = CEDrop.getDropConfigListByGroupId(player, selDropId, 1);
                SDDrop.processDrop(player, dropList, drop);

                //次数叠加
                if (dropCount + 1 < dropSetLength) {
                    lottery.putDropCount(lotteryDropId, dropCount + 1);
                }
                else {
                    //奖励组用完
                    lottery.putDropCount(lotteryDropId, 0);
                    lottery.putBaseIndex(baseConfig.id, lotteryDropConfig.nextIndex);
                }
            }

            //首次获得
            const newPetIdList: number[] = [];
            {
                const newPetLen = ownPetIdList.length;
                if (newPetLen !== oldPetLen) {
                    const petList = player.petManager.getPetValues();
                    for (let n = oldPetLen; n < newPetLen; n++) {
                        const configId = ownPetIdList[n];
                        const len = petList.length - 1;
                        for (let i = 0; i < playTimes; i++) {
                            const pet = petList[len - i];
                            if (pet.configId === configId) {
                                newPetIdList.push(pet.petId);
                            }
                        }
                    }
                }
            }

            const fullInfo = drop.toFullInfo(player);
            const fullInfoStrv: string = fullInfo.stringify(true);
            fullInfo.destroy();

            //更新与掉落
            const dropInfo = SDDrop.giveDropToPlayer(player, drop);

            //统计
            {
                switch (baseConfig.lotteryType) {
                    case E_LotteryType.Gold:
                        SDMission.addSaveEventCount(player, E_MissionEventType.LOTTERY_COIN, playTimes);
                        break;
                    case E_LotteryType.Diamond:
                        SDMission.addSaveEventCount(player, E_MissionEventType.LOTTERY_DIAMOND, playTimes);
                        break;
                    case E_LotteryType.Pet:
                        SDMission.addSaveEventCount(player, E_MissionEventType.LOTTERY_PET, playTimes);
                        break;
                    case E_LotteryType.TurnTable:
                        SDMission.addSaveEventCount(player, E_MissionEventType.LOTTERY_TURNTABLE, playTimes);
                        break;
                    default:
                        break;
                }
            }

            //系统通知
            let chatMsgStrv: string = null;
            if (baseConfig.lotteryType >= E_LotteryType.Gold
                && baseConfig.lotteryType <= E_LotteryType.Pet
                && fullInfoStrv
                && fullInfoStrv.length > 0) {
                //掉落详情
                const chatMsg = await SDChat.getDefChatMessage(this.app, session, nowTime, E_ChatChannel.System, E_ChatSenderType.PlayerLottery, player);
                chatMsg.putParamNum(E_ChatParamNum.ContentId, 2116);
                chatMsg.putParamNum(E_ChatParamNum.LotterType, baseConfig.lotteryType);
                chatMsg.putParamNum(E_ChatParamNum.LotterPlayTimes, playTimes);
                chatMsg.putParamStr(E_ChatParamStr.LotterDropFullInfo, fullInfoStrv);
                chatMsgStrv = chatMsg.stringify(true);
                chatMsg.destroy();
            }

            //返回信息
            const msgReturn = {
                c: 0,
                drop: dropInfo,
                times: playTimes,
                newPetIDs: newPetIdList,
                dropIDs: returnDropIdList,
            };

            if (chatMsgStrv) {
                msgReturn[CHAT_RETURN_MSG_FLAG] = chatMsgStrv;
            }

            return msgReturn;
        });
    }
}