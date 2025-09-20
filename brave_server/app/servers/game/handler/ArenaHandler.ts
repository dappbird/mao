import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { DBInfo } from "../../../data/database/DBInfo";
import { DBUtils } from "../../../data/database/DBUtils";
import { E_ArenaGlobal } from "../../../data/defs/arena/E_ArenaGlobal";
import { E_ArenaPlayerType } from "../../../data/defs/arena/E_ArenaPlayerType";
import { E_DBRecordType } from "../../../data/defs/data_base/E_DBRecordType";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { E_ItemID } from "../../../data/defs/item/E_ItemID";
import { E_PetConfig } from "../../../data/defs/pet/E_PetConfig";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDArenaGlobal } from "../../../data/excel/CDArenaGlobal";
import { CDItem } from "../../../data/excel/CDItem";
import { SDArena } from "../../../data/server/SDArena";
import { SDItem } from "../../../data/server/SDItem";
import { SDPet } from "../../../data/server/SDPet";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { ArenaClientHistory } from "../../../data/struct/ArenaClientHistory";
import { ArenaRankPlayer } from "../../../data/struct/ArenaRankPlayer";
import { ArenaRecord } from "../../../data/struct/ArenaRecord";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new ArenaHandler(app);
}

export class ArenaHandler {
    constructor(private app: Application) {

    }


    /**
    * 日常更新
    * @param msg 
    * @param session 
    * @returns 
    */
    public async dailyUpdate(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            await SDArena.checkDailyUpdate(this.app, session, player);
            return {
                c: 0
            };
        });
    }


    /**
     * 创建邮件
     * @param msg 
     * @param session 
     * @returns 
     */
    public async createMail(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            SDArena.createMail(player);
            return {
                c: 0
            };
        });
    }


    /**
     * 宠物上阵
     * @param msg 
     * @param session 
     */
    public async petOn(msg: any, session: BackendSession) {

        const petId: number = msg.id;

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

            //找不到宠物
            const pet = player.petManager.getPet(petId);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId,
                });
            }

            if (0 === pet.arenaPos) {
                const vs = player.arena.getPetValues();
                let pos = 0;
                for (let i = 1; i <= E_PetConfig.MaxFightPos; i++) {
                    if (!SDPet.isFightPosOpen(player, i)) {
                        continue;
                    }
                    if (vs.indexOf(i) === -1) {
                        pos = i;
                        break;
                    }
                }

                if (0 === pos) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: 1,
                        i: pet.petId,
                    });
                }

                player.arena.putPet(petId, pos);
                pet.arenaPos = pos;
            }

            return {
                c: 0,
                id: petId,
                pos: pet.arenaPos
            };
        });
    }


    /**
     * 宠物下阵
     * @param msg 
     * @param session 
     */
    public async petOff(msg: any, session: BackendSession) {

        const petId: number = msg.id;

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

            //找不到宠物
            const pet = player.petManager.getPet(petId);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId,
                });
            }

            player.arena.removePet(petId);
            pet.arenaPos = 0;

            return {
                c: 0,
                id: petId
            };
        });
    }


    /**
     * 获取历史记录详情
     * @param msg 
     * @param session 
     */
    public async getHistory(msg: any, session: BackendSession) {

        const ids: number[] = msg.record_ids;
        if (!ids || !(ids instanceof Array)) {
            return {
                c: E_MsgCode.ParamError
            };
        }

        const playerId = Number(session.uid);
        const result = ArenaClientHistory.create();
        const dbInfo = DBInfo.create();

        for (let i = 0; i < ids.length; i++) {
            dbInfo.dbJsonData = null;       //故意置空来加载信息
            dbInfo.init(E_DBType.CommonRecord, E_DBRecordType.ArenaBattle, ids[i]);
            const success = await DBUtils.load(this.app, session, dbInfo);
            if (!success || !dbInfo.dbJsonData) {
                result.addNotFound(ids[i]);
                continue;
            }

            const r = ArenaRecord.create(dbInfo.dbJsonData);
            if ((r.leftPlayer.player.snapshot.playerId !== playerId || r.leftPlayer.player.playerType !== E_ArenaPlayerType.Player)
                && (r.rightPlayer.player.snapshot.playerId !== playerId || r.rightPlayer.player.playerType !== E_ArenaPlayerType.Player)) {
                result.addNotAccess(ids[i]);
                r.destroy();
                continue;
            }

            result.putRecord(ids[i], r);
        }

        const content = result.stringify(true);
        dbInfo.destroy();
        result.destroy();

        return {
            c: 0,
            history: content
        };
    }


    /**
    * 刷新对手
    * @param msg 
    * @param session 
    */
    public async refreshEnemy(msg: any, session: BackendSession) {

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const nowTime = ITimer.getServerTime();
            const delay = SDArena.getRefreshCountDown(player, nowTime);

            if (delay > 0) {
                return {
                    c: E_MsgCode.ArenaRefreshCD,
                    i: delay
                }
            }

            player.arena.lastRefreshTime = nowTime;
            await SDArena.refreshPlayer(this.app, session, player);

            return {
                c: 0
            };
        });
    }


    /**
     * 购买挑战卷轴
     * @param msg 
     * @param session 
     */
    public async buyReel(msg: any, session: BackendSession) {

        let buyNum: number = msg.num || 1;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const maxv = CDArenaGlobal.getData(E_ArenaGlobal.ScrollBuyTime).value;
            if (player.arena.dailyReelBuy >= maxv) {
                return {
                    c: E_MsgCode.ArenaReelBuyMaxLimit,
                    i: maxv
                }
            }

            if (buyNum > maxv - player.arena.dailyReelBuy) {
                buyNum = maxv - player.arena.dailyReelBuy;
            }

            //消耗道具
            const costItemID = CDArenaGlobal.getData(E_ArenaGlobal.BuyReelCostItemId).value;
            const costItemNum = buyNum * CDArenaGlobal.getData(E_ArenaGlobal.BuyReelCostItemNum).value;
            if (costItemID > 0 && costItemNum > 0) {
                const itemConfig = CDItem.getData(costItemID);
                if (!itemConfig) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemConfigNotFind,
                        i: costItemID
                    });
                }

                const count = player.getItemNum(costItemID);

                //道具不足
                if (count < costItemNum) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemNotEnough,
                        i: costItemID,
                        have: count,
                        need: costItemNum
                    });
                }
            }

            const nowTime = ITimer.getServerTime();
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            SDItem.updateItemNum(player, E_ItemID.ArenaBattleReel, buyNum, nowTime);
            player.arena.dailyReelBuy += buyNum;

            return {
                c: 0,
                num: buyNum
            };
        });
    }


    /**
     * 获取排行榜
     * @param msg 
     * @param session 
     * @returns 
     */
    public async rank(
        msg: any,
        session: BackendSession
    ) {

        return await SDPlayer.lockSelfProcess(this.app, session, async (myplayer: Player) => {

            const needSelfIndex = msg.self === 1 || msg.self === true; //需要知道自己的排名信息
            const needCount = msg.count === 1 || msg.count === true;

            const startIndex: number = msg.startIndex;
            const endIndex: number = msg.endIndex;

            const rankName = SDArena.RANK_NAME;
            const rankCount = SDArena.RANK_COUNT;

            const serverId = myplayer.server.serverId;

            const infos = await this.app.rpc.data.RedisUtils.zrevrange(session, serverId, rankName, startIndex, endIndex, true);
            const list: string[] = [];
            const r = {
                c: 0,
                startIndex: startIndex,
                endIndex: endIndex,
                index: -1,
                count: 0,
                list: list
            };

            if (needSelfIndex) {
                const selfIdx = await this.app.rpc.data.RedisUtils.zrevrank(session, serverId, rankName, session.uid);
                r.index = selfIdx >= rankCount ? -1 : selfIdx;
            }

            if (needCount) {
                r.count = await this.app.rpc.data.RedisUtils.zcard(session, serverId, rankName);
                if (r.count > rankCount) {
                    r.count = rankCount;
                }
            }

            const loadData = DBInfo.create();
            const player = Player.create();
            const rankPlayer = ArenaRankPlayer.create();

            for (let i = 0, len = infos.length; i < len; i += 2) {
                const playerId = Number(infos[i]);
                const score = Number(infos[i + 1]);

                loadData.dbJsonData = null;     //故意置空来加载信息
                loadData.init(E_DBType.Player, playerId);
                await DBUtils.load(this.app, session, loadData);
                player.parse(loadData.dbJsonData);

                rankPlayer.snapshot.parse(player);
                rankPlayer.arenaScore = score;
                rankPlayer.fightScore = SDArena.getFightScore(player);
                rankPlayer.rankIndex = startIndex + i;
                rankPlayer.playerType = E_ArenaPlayerType.Player;

                list.push(rankPlayer.stringify(true));
            }

            rankPlayer.destroy();
            player.destroy();
            loadData.destroy();

            return r;
        });
    }

}