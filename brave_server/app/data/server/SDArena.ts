import { Application, FrontendOrBackendSession } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { HashMap } from "../../api/struct/HashMap";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { ExceptionUtils } from "../../utils/ExceptionUtils";
import { GET_LOCK_LOAD_T } from "../../utils/LockerUtils";
import { DBInfo } from "../database/DBInfo";
import { DBUtils } from "../database/DBUtils";
import { E_ArenaGlobal } from "../defs/arena/E_ArenaGlobal";
import { E_ArenaPlayerType } from "../defs/arena/E_ArenaPlayerType";
import { E_ChatChannel } from "../defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../defs/chat/E_ChatParamNum";
import { E_ChatSenderType } from "../defs/chat/E_ChatSenderType";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_DBRecordType } from "../defs/data_base/E_DBRecordType";
import { E_DBType } from "../defs/data_base/E_DBType";
import { E_DropFromType } from "../defs/item/E_DropFromType";
import { E_ItemID } from "../defs/item/E_ItemID";
import { E_MailConfig } from "../defs/mail/E_MailConfig";
import { E_MailFromType } from "../defs/mail/E_MailFromType";
import { E_MailRewardStatus } from "../defs/mail/E_MailRewardStatus";
import { E_MailType } from "../defs/mail/E_MailType";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { E_PetBelongType } from "../defs/pet/E_PetBelongType";
import { E_PlayerIncID } from "../defs/player/E_PlayerIncID";
import { E_PlayerSpecialId } from "../defs/player/E_PlayerSpecialId";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { E_BattleAttr } from "../defs/server_fight/E_BattleAttr";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { E_SystemNotifyType } from "../defs/systems/E_SystemNotifyType";
import { CDArenaGlobal } from "../excel/CDArenaGlobal";
import { CDArenaRobot } from "../excel/CDArenaRobot";
import { CDArenaRule, E_CDArenaRule } from "../excel/CDArenaRule";
import { CDMail } from "../excel/CDMail";
import { CDMonster } from "../excel/CDMonster";
import { CDStage } from "../excel/CDStage";
import { CDUnit } from "../excel/CDUnit";
import { CEDrop } from "../excel_extend/CEDrop";
import { CERankArenaReward } from "../excel_extend/CERankArenaReward";
import { ArenaBattleHistory } from "../struct/ArenaBattleHistory";
import { ArenaRankPlayer } from "../struct/ArenaRankPlayer";
import { ArenaRankReward } from "../struct/ArenaRankReward";
import { ArenaRecord } from "../struct/ArenaRecord";
import { ArenaRecordPlayer } from "../struct/ArenaRecordPlayer";
import { BattleRecords } from "../struct/BattleRecords";
import { BattleReport } from "../struct/BattleReport";
import { Mail } from "../struct/Mail";
import { Player } from "../struct/Player";
import { SysArenaRewardInfo } from "../struct/SysArenaRewardInfo";
import { SystemPlayer } from "../struct/SystemPlayer";
import { LanguageUtils } from "../utils/LanguageUtils";
import { SDActivity, SDActivityStatus } from "./SDActivity";
import { SDBattle } from "./SDBattle";
import { SDChat } from "./SDChat";
import { SDDrop } from "./SDDrop";
import { SDItem } from "./SDItem";
import { SDMission } from "./SDMission";
import { SDMonster } from "./SDMonster";
import { SDPet } from "./SDPet";
import { SDPlayer } from "./SDPlayer";


/**竞技场可挑战对象的最大个数 */
export const ARENA_ENEMY_MAX_NUM = 5;


/**
 * 数据-竞技场
 */
export abstract class SDArena {


    /**
     * 获取倒计时
     * @param player 
     * @param nowTime 
     * @returns  <= 0-可以刷新， >0需要的时间
     */
    public static getRefreshCountDown(
        player: Player,
        nowTime: number
    ): number {

        if (0 === player.arena.lastRefreshTime) {
            return 0;
        }

        const cds = CDArenaGlobal.getData(E_ArenaGlobal.FreshTime).value;
        const cd = E_TimeConfig.Second * cds;
        const delay = (player.arena.lastRefreshTime + cd) - nowTime;

        return delay > 0 ? delay : 0;
    }


    /**
     * 需要跨日更新
     * @param player 
     * @param nowTime 
     * @returns 
     */
    public static isNeedDailyUpdate(
        player: Player,
        nowTime = ITimer.getServerTime()
    ): boolean {

        const zt = TimerUtils.getDayZeroTime(nowTime);
        const lzt = TimerUtils.getDayZeroTime(player.arena.dailyFirstTime);
        if (zt !== lzt) {
            return true;
        }

        return false;
    }


    /**
    * 是否需要创建邮件
    * @param player 
    * @returns 
    */
    public static isNeedReqCreateMail(player: Player): boolean {
        const vs = player.arena.getRankRewardKeys();
        return vs.length > 0;
    }


    /**
    * 获取战力值
    * @param player 
    * @returns 
    */
    public static getFightScore(player: Player): number {

        const skillIdLevels = SDPlayer.getPlayerSkillIdLevels(player, []);
        const list = SDPlayer.getPlayerAttrs(player, skillIdLevels, [], E_PetBelongType.Arena);
        const score = SDBattle.getFightScore(list);

        return Math.floor(score);
    }


    /**
     * 获取当前赛季的开始时间
     * @param player 
     * @param nowTime 
     * @param getLast 当前没开取上一次开的时间
     */
    public static getCurrentArenaStartTime(
        player: Player,
        nowTime: number,
        getLast = true
    ): number {

        const activityId = CDArenaGlobal.getData(E_ArenaGlobal.ActivityID).value;
        const status = SDActivityStatus.createNew();
        SDActivity.getOpenStatus(player, activityId, nowTime, status);

        let time = 0;
        if (status.exist) {
            if (nowTime >= status.startTime && nowTime <= status.endTime) {
                time = status.startTime;
            }
        }

        //当前没有，取上一赛季的时间
        if (time === 0 && getLast) {
            const lt = SDActivity.getLastOpenTime(player, activityId, nowTime);
            if (lt >= 0) {
                time = lt;
            }
        }

        status.destroy();

        return time;
    }


    //client-export-end (客户端以下代码不导出)


    /**排行榜长度 */
    public static readonly RANK_COUNT = 100;
    /**排行榜名字 */
    public static readonly RANK_NAME = 'ArenaRank';

    /**怪物 */
    private static readonly monsterMap = new HashMap<number, ArenaRankPlayer>();
    /**机器人 */
    private static readonly robotMap = new HashMap<number, ArenaRankPlayer>();


    /**
    * 系统更新
    * @param app 
    * @param session 
    * @param sysPlayer 
    * @param nowTime 
    */
    public static async sysUpdate(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number
    ) {

        const activityId = CDArenaGlobal.getData(E_ArenaGlobal.ActivityID).value;
        const status = SDActivityStatus.createNew();

        //旧赛季到结算时间
        if (sysPlayer.arena.lastRankStartTime > 0) {
            SDActivity.getOpenStatus(null, activityId, sysPlayer.arena.lastRankStartTime, status, sysPlayer.serverCreateTime);
            if (nowTime >= status.endTime) {
                await this.checkNewRankReward(app, session, sysPlayer, nowTime, status.endTime);     //新排行榜发放奖励
                sysPlayer.arena.lastRankStartTime = 0;
                sysPlayer.updateCount++;
            }
        }

        //新排行榜要开启
        if (0 === sysPlayer.arena.lastRankStartTime) {
            SDActivity.getOpenStatus(null, activityId, nowTime, status, sysPlayer.serverCreateTime);
            if (status.exist
                && nowTime >= status.startTime
                && nowTime <= status.endTime) {
                //开始之前先清空旧数据
                await this.chekClearRank(app, session, sysPlayer, nowTime);
                sysPlayer.arena.lastRankStartTime = nowTime;
                sysPlayer.updateCount++;
            }
        }

        //分发奖励
        await this.giveRankReward(app, session, sysPlayer, nowTime);
        //
        status.destroy();
    }


    /**
     * 新排行榜奖励与奖励
     * @param app 
     * @param session 
     * @param sysPlayer 
     * @param nowTime 
     * @param endTime 
     */
    private static async checkNewRankReward(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number,
        endTime: number
    ) {

        const arena = sysPlayer.arena;

        //执行
        {
            const infos = await app.rpc.data.RedisUtils.zrevrange(session, sysPlayer.serverId, this.RANK_NAME, 0, -1, true);

            const newRank = SysArenaRewardInfo.create();
            newRank.time = endTime;
            arena.putHistory(endTime, newRank);

            const rankList = newRank.getRankList();
            const undoIndexList = newRank.getUndoIndexList();

            //有人参加再产生
            if (infos.length >= 2) {
                for (let i = 0, len = infos.length; i < len; i += 2) {
                    rankList[i] = Number(infos[i]);                 //playerId
                    rankList[i + 1] = Number(infos[i + 1]);         //score
                    undoIndexList.push(i);
                }
            }

            //广播信息
            if (infos.length >= 2) {
                const chatMsg = await SDChat.getDefChatMessage(app, session, nowTime, E_ChatChannel.System, E_ChatSenderType.ArenaRank, null, sysPlayer);
                chatMsg.putParamNum(E_ChatParamNum.PlayerId, Number(infos[0]));
                chatMsg.putParamNum(E_ChatParamNum.ContentId, 2120);
                chatMsg.putParamNum(E_ChatParamNum.ArenaRankIndex, 1);
                await SDChat.sendComplete(app, session, chatMsg);
            }
        }

        //排行榜最多保存 x 个
        {
            const saveCapacity = E_MailConfig.TimeoutMaxDay;
            const ks = arena.getHistoryKeys();
            while (ks.length > saveCapacity) {
                arena.removeHistory(ks[0]);
            }
        }

        //更新统计时间
        arena.rewardGiveTime = nowTime;
        sysPlayer.updateCount++;
    }


    /**
     * 清空排行榜
     * @param app 
     * @param sysPlayer
     * @param nowTime
     */
    private static async chekClearRank(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number
    ) {
        //执行
        {
            await app.rpc.data.RedisUtils.zremrangebyscore(session, sysPlayer.serverId, this.RANK_NAME, 0, Number.MAX_SAFE_INTEGER);
        }
        sysPlayer.arena.clearRankTime = nowTime;
        sysPlayer.updateCount++;
    }


    /**
     * 确认排名给奖励
     * @param app 
     * @param sysPlayer 
     * @param nowTime
     */
    private static async giveRankReward(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number
    ) {

        const createStartTime = nowTime - E_MailConfig.TimeoutMaxDay * E_TimeConfig.Day;
        const arena = sysPlayer.arena;
        const hisList = arena.getHistoryValues();
        const MAX_CREATE = 50;        //一次发放限定个数

        let createCount = 0;

        for (let hisIdx = hisList.length - 1; hisIdx >= 0; hisIdx--) {
            const history = hisList[hisIdx];
            const undoIndexList = history.getUndoIndexList();
            if (0 === undoIndexList.length) {
                continue;       //全部发放完
            }

            const time = history.time;
            if (time <= createStartTime) {
                continue;       //就算发放，邮件也过期了
            }

            const infos = history.getRankList();

            for (let i = undoIndexList.length - 1; i >= 0; i--) {

                const idx = undoIndexList.pop();
                const playerId = infos[idx];
                const score = infos[idx + 1];
                let online = false;
                let arr: ArenaRankReward = null;

                //更改玩家数据
                const msg = await SDPlayer.lockSelfProcess(app, session, (player: Player) => {

                    online = player.playerInfo.online;

                    const exist = player.arena.getRankReward(time);
                    if (exist) {
                        return ExceptionUtils.addMsgErrorInfo({
                            c: 1
                        });
                    }
                    else {
                        arr = ArenaRankReward.create();
                        arr.time = time;
                        arr.rankIndex = Math.floor(idx / 2);
                        arr.rankScore = score;
                        player.arena.putRankReward(time, arr.clone());
                        return {
                            c: 0
                        };
                    }
                }, playerId);

                //保存成功
                if (msg && typeof (msg) === 'object' && msg.c === 0) {
                    if (online) {
                        SDPlayer.notify(app, session, sysPlayer.serverId, playerId, E_SystemNotifyType.ArenaRankReward, arr.stringify(true));
                    }
                }
                else {
                    if (!msg || typeof (msg) !== 'object' || msg.c !== 1) {
                        undoIndexList.unshift(idx);     //不成功，把id加回去
                    }
                }

                if (arr) {
                    arr.destroy();
                }

                sysPlayer.updateCount++;

                if (++createCount >= MAX_CREATE) {
                    return;
                }
            }
        }
    }


    /**
    * 更新排行榜
    * @param player 
    */
    public static async updateRankSet(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        await app.rpc.data.RedisUtils.zadd(session, player.server.serverId, this.RANK_NAME, player.arena.arenaScore, player.playerId + '');
    }


    /**
     * 获取排名
     * @param app 
     * @param player 
     * @returns 排名，或者-1-不再排名中
     */
    public static async getRankIndex(
        app: Application,
        session: FrontendOrBackendSession,
        serverId: number,
        player: Player | number
    ) {
        const id = (player instanceof Player) ? player.playerId : player;
        const idx = await app.rpc.data.RedisUtils.zrevrank(session, serverId, this.RANK_NAME, id + '');
        return typeof (idx) === 'number' ? idx : -1;
    }


    /**
     * 创建邮件
     * @param player 
     */
    public static createMail(player: Player): void {

        const rewardTimes = player.arena.getRankRewardKeys();
        const rewardList = player.arena.getRankRewardValues();

        for (let i = rewardList.length - 1; i >= 0; i--) {
            const r = rewardList[i];
            const rankConfig = CERankArenaReward.getRankIndexReward(r.rankIndex);
            const configId = rankConfig.mailid;
            const config = CDMail.getData(configId);
            let drop: SDDrop = null;

            //掉落物品
            if (config && config.drop > 0) {
                const dropList = CEDrop.getDropConfigListByGroupId(player, config.drop, 1);
                drop = SDDrop.create();
                SDDrop.processDrop(player, dropList, drop);
            }

            //创建邮件
            const mail = Mail.create();
            {
                mail.mailId = SDPlayer.getUniqueIndex(player, E_PlayerIncID.Mail);
                player.mailBox.putMail(mail.mailId, mail);

                mail.mailType = E_MailType.ArenaRank;
                mail.readed = false;
                mail.rewardStatus = E_MailRewardStatus.None;
                mail.createTime = rewardTimes[i];
                mail.validTime = mail.createTime + E_TimeConfig.Day * E_MailConfig.TimeoutMaxDay;
                mail.mailFromType = E_MailFromType.Excel;
                mail.configId = configId;
                mail.param = r.rankIndex + ', ' + r.rankScore;
            }

            //给奖励
            if (drop && drop.getDropCount() > 0) {
                mail.rewardStatus = E_MailRewardStatus.Doing;
                drop.processBuffAdded(player, E_DropFromType.ArenaRank);
                drop.copyToDropContent(player, mail.drop);
            }

            //释放资源
            if (drop) {
                drop.destroy();
                drop = null;
            }
        }

        //创建完清空数据
        player.arena.clearRankRewardMap();
    }


    /**
     * 创建初始化
     * @param app 
     * @param player 
     */
    public static async createInit(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        await this.checkDailyUpdate(app, session, player, player.playerInfo.createTime);
        this.resetArenaScore(player, player.playerInfo.createTime);
    }


    /**
     * 登录
     * @param app 
     * @param player 
     */
    public static async processLogin(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        await this.checkDailyUpdate(app, session, player, player.playerInfo.loginTime);
        this.resetArenaScore(player, player.playerInfo.loginTime);
        this.createMail(player);
    }


    /**
     *  不同一天更新
     * @param app 
     * @param session 
     * @param player 
     * @param nowTime 
     * @returns 
     */
    public static async checkDailyUpdate(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        nowTime = ITimer.getServerTime()
    ) {

        //旧号 -> 自动刷新一次
        if (player.arena.getEnemyKeys().length === 0) {
            await this.refreshPlayer(app, session, player);
        }

        if (!this.isNeedDailyUpdate(player, nowTime)) {
            return;
        }

        player.arena.dailyFirstTime = nowTime;
        player.arena.dailyChallenge = 0;
        player.arena.dailyReelBuy = 0;
    }


    /**
     * 新赛季重置积分
     * @param player 
     * @param nowTime 
     */
    public static resetArenaScore(
        player: Player,
        nowTime = ITimer.getServerTime()
    ): void {

        const activityId = CDArenaGlobal.getData(E_ArenaGlobal.ActivityID).value;
        const status = SDActivity.getOpenStatus(player, activityId, nowTime);
        const arena = player.arena;

        if ((status.exist && (status.startTime !== arena.joinRankStartTime || 0 === status.startTime))
            || (!status.exist && 0 !== arena.joinRankStartTime)) {
            //新赛季
            arena.join = false;
            arena.joinRankStartTime = 0;
            arena.arenaScore = CDArenaGlobal.getData(E_ArenaGlobal.InitialPoints).value;
            arena.challengeNative = 0;
            arena.challengeActive = 0;
        }
        status.destroy();
    }


    /**
     * 获取是否能挑战
     * @param player 
     */
    private static checkCanFightStatus(player: Player): any {

        //活动未开启
        const activityId = CDArenaGlobal.getData(E_ArenaGlobal.ActivityID).value;
        if (!SDActivity.isOpen(player, activityId)) {
            return [E_MsgCode.ActiveUnOpen, activityId];
        }

        //挑战卷轴不足
        const free = CDArenaGlobal.getData(E_ArenaGlobal.FreeTime).value;
        const itemId = E_ItemID.ArenaBattleReel;
        if (player.arena.dailyChallenge >= free && player.getItemNum(itemId) <= 0) {
            return [E_MsgCode.ItemNotEnough, itemId];
        }

        return null;
    }


    /**
     * 刷新挑战玩家
     * @param player 
     */
    public static async refreshPlayer(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        //清空旧玩家
        {
            const vs = player.arena.getEnemyValues();
            for (let i = vs.length - 1; i >= 0; i--) {
                vs[i].destroy();
            }
            player.arena.clearEnemyMap();
        }

        const myScore = player.arena.arenaScore;

        //获取玩家配置
        let robotConfig: CDArenaRobot = null;
        {
            const list = CDArenaRobot.datas.getValues();
            let selIdx = list.length - 1;
            for (let i = 0; i < selIdx; i++) {
                if (myScore <= list[i].scoreUp) {
                    selIdx = i;
                    break;
                }
            }
            robotConfig = list[selIdx];
        }

        //获取区间配置
        let ruleConfig: CDArenaRule = null;
        {
            const list = CDArenaRule.datas.getValues();
            let selIdx = list.length - 1;
            for (let i = 0; i < selIdx; i++) {
                if (myScore >= list[i].score) {
                    selIdx = i;
                    break;
                }
            }
            ruleConfig = list[selIdx];
        }

        //随机角色
        {
            const specialId = 'z' + E_PlayerSpecialId.ArenaRankTestId;
            const myPlayerId = player.playerId;
            const playerNum = robotConfig.playerNum;
            const serverId = player.server.serverId;

            for (let i = 0; i < playerNum; i++) {

                const idx = E_CDArenaRule.rankRange1 + 2 * i;
                let minScore = ruleConfig.getAttr(idx);
                let maxScore = ruleConfig.getAttr(idx + 1);
                if (minScore > maxScore) {
                    const t = minScore;
                    minScore = maxScore;
                    maxScore = t;
                }

                //插入一个用来获取第几名
                await app.rpc.data.RedisUtils.zadd(session, serverId, this.RANK_NAME, minScore - 1, specialId);
                const minIdx = await app.rpc.data.RedisUtils.zrank(session, serverId, this.RANK_NAME, specialId);

                await app.rpc.data.RedisUtils.zadd(session, serverId, this.RANK_NAME, maxScore, specialId);
                const maxIdx = await app.rpc.data.RedisUtils.zrank(session, serverId, this.RANK_NAME, specialId);

                await app.rpc.data.RedisUtils.zrem(session, serverId, this.RANK_NAME, specialId);

                if (minIdx > maxIdx - 1) {
                    continue;
                }

                for (let j = maxIdx - minIdx + 1; j >= 0; j--) {
                    const idx = MathUtils.random(minIdx, maxIdx - 1);
                    const infos = await app.rpc.data.RedisUtils.zrange(session, serverId, this.RANK_NAME, idx, idx);
                    if (infos.length === 0) {
                        continue;       //没有对象
                    }

                    const playerId = Number(infos[0]);
                    if (playerId === myPlayerId) {
                        continue;       //自己
                    }

                    if (player.arena.getEnemy(playerId)) {
                        continue;        //已在列表中
                    }

                    const arp = await this.getPlayer(app, session, playerId);
                    if (arp) {
                        player.arena.putEnemy(arp.snapshot.playerId, arp);
                        break;
                    }
                }
            }
        }

        //随机npc
        {
            const robotIds: number[] = [];
            const monsterIds: number[] = [];
            {
                {
                    const dst = robotIds;
                    const src = robotConfig.stage;
                    for (let i = 0, len = src.length; i < len; i++) {
                        dst[i] = src[i];
                    }
                }
                {
                    const dst = monsterIds;
                    const src = robotConfig.mosterid;
                    for (let i = 0, len = src.length; i < len; i++) {
                        dst[i] = src[i];
                    }
                }
            }

            const configIdLen = robotIds.length + monsterIds.length;
            if (configIdLen <= 0) {
                return;
            }

            const addOneNpc = (idx: number, robot: boolean) => {
                const arp = robot ? this.getRobot(robotConfig, idx) : this.getMonster(robotConfig, idx);
                if (arp) {
                    player.arena.putEnemy(arp.snapshot.playerId, arp);
                }
            };

            let needNpc = ARENA_ENEMY_MAX_NUM - player.arena.getEnemyKeys().length;

            while (needNpc >= configIdLen) {
                for (let i = 0; i < configIdLen; i++) {
                    const robot = i < robotIds.length;
                    addOneNpc(robot ? i : (i - robotIds.length), robot);
                }
                needNpc -= configIdLen;
            }

            for (let i = 0; i < needNpc; i++) {
                const newLen = robotIds.length + monsterIds.length;
                const ridx = Math.floor(Math.random() * newLen * 1000) % newLen;
                const robot = ridx < robotIds.length;

                let idx = 0;

                if (robot) {
                    idx = robotConfig.stage.indexOf(robotIds[ridx]);
                    robotIds.splice(ridx, 1);
                }
                else {
                    const midx = ridx - robotIds.length;
                    idx = robotConfig.mosterid.indexOf(monsterIds[midx]);
                    monsterIds.splice(midx, 1);
                }

                addOneNpc(idx, robot);
            }
        }
    }


    /**
     * 获取玩家对象
     * @param playerId 
     */
    private static async getPlayer(
        app: Application,
        session: FrontendOrBackendSession,
        playerId: number
    ): Promise<ArenaRankPlayer> {

        const dbInfo = DBInfo.create().init(E_DBType.Player, playerId);
        const success = await DBUtils.load(app, session, dbInfo);
        DBUtils.parse(dbInfo);

        let arp: ArenaRankPlayer = null;
        if (success && dbInfo.classData) {
            const player: Player = dbInfo.classData;

            arp = ArenaRankPlayer.create();

            arp.playerType = E_ArenaPlayerType.Player;
            arp.monsterConfigId = 0;
            arp.snapshot.parse(player);
            arp.arenaScore = player.arena.arenaScore;
            arp.fightScore = this.getFightScore(player);
            arp.rankIndex = await this.getRankIndex(app, session, player.server.serverId, player);
        }

        dbInfo.destroy();
        return arp;
    }


    /**
     * 获取机器人关卡
     * @param config 
     * @param idx 
     */
    private static getRobot(
        config: CDArenaRobot,
        idx: number
    ): ArenaRankPlayer {

        const id = config.stage[idx];
        const playerId = E_PlayerSpecialId.ArenaRobotId + id;
        let arp = this.robotMap.get(playerId);

        if (!arp) {
            const stageConfig = CDStage.getData(id);
            if (stageConfig) {
                arp = this.createMonster(stageConfig.boss);
                if (arp) {
                    arp.playerType = E_ArenaPlayerType.Robot;
                    arp.snapshot.playerId = playerId;
                    this.robotMap.put(playerId, arp);
                }
            }
        }

        if (arp) {
            arp = arp.clone();
            arp.arenaScore = config.score[MathUtils.clamp(idx, 0, config.score.length - 1)];
        }

        return arp;
    }


    /**
    * 获取怪物
    * @param config 
    * @param idx 
    */
    private static getMonster(
        config: CDArenaRobot,
        idx: number
    ): ArenaRankPlayer {

        const id = config.mosterid[idx];
        const playerId = E_PlayerSpecialId.ArenaMonsterId + id;
        let arp = this.monsterMap.get(playerId);

        if (!arp) {
            arp = this.createMonster(id);
            if (arp) {
                arp.playerType = E_ArenaPlayerType.Monster;
                arp.snapshot.playerId = playerId;
                this.monsterMap.put(playerId, arp);
            }
        }

        if (arp) {
            arp = arp.clone();
            arp.arenaScore = config.score[MathUtils.clamp(idx, 0, config.score.length - 1)];
        }

        return arp;
    }


    /**
     * 创建怪物玩家
     * @param monster
     * @returns 
     */
    private static createMonster(
        monster: number | CDMonster
    ): ArenaRankPlayer {

        const monsterConfig = (monster instanceof CDMonster) ? monster : CDMonster.getData(monster);
        if (!monsterConfig) {
            return null;
        }

        const unitConfig = CDUnit.getData(monsterConfig.unitID);
        if (!unitConfig) {
            return null;
        }

        const arp = ArenaRankPlayer.create();
        arp.playerType = E_ArenaPlayerType.Robot;
        arp.monsterConfigId = monsterConfig.id;
        arp.fightScore = SDMonster.getFightScore(monsterConfig);
        arp.rankIndex = -1;

        const snapshot = arp.snapshot;
        const info = snapshot.playerInfo;
        info.nickname = LanguageUtils.getV(unitConfig.name);
        info.level = monsterConfig.level;

        return arp;

        //外部需要写入 
        // arp.arena_score 
        // info.head 
        // snapshot.playerId
    }





    /**
     * 获取战报
     * @param app 
     * @param session 
     * @param player 
     * @param enemyType 
     * @param enemyId 
     * @returns 
     */
    public static async battleReport(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        enemyType: number,
        enemyId: number,
    ) {

        // 挑战对象是否在挑战榜里
        const enemy = player.arena.getEnemy(enemyId);
        if (!enemy) {
            return {
                c: E_MsgCode.ArenaEnemyNotInList,
                i: enemyId
            }
        }

        // 是否满足挑战条件
        const status = this.checkCanFightStatus(player);
        if (status) {
            return {
                c: status[0],
                i: status[1]
            }
        }

        if (enemyType !== enemy.playerType) {
            enemyType = enemy.playerType;       //调整，可能数据被篡改
        }

        let rightPlayer: Player = null;

        if (enemyType === E_ArenaPlayerType.Player) {
            const loadData = DBInfo.create().init(E_DBType.Player, enemyId);
            await DBUtils.load(app, session, loadData);
            DBUtils.parse(loadData);

            rightPlayer = loadData.classData;
            loadData.classData = null;
            loadData.destroy();

            if (!rightPlayer) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PlayerNotFind,
                    i: enemyId
                });
            }
        }

        const report = BattleReport.create();

        //战场信息
        const rinfo = report.info;
        {
            rinfo.enemyType = enemyType;
            rinfo.enemyId = enemyId;
            rinfo.arenaLeftScore = player.arena.arenaScore;
        }

        //自己
        {
            const camp = E_Camp.Left;
            SDPlayer.getBattleData(player, report, camp);
            SDPet.loadBattleData(player, report, camp, player.arena.getPetKeys(), player.arena.getPetValues());
        }

        //敌方
        {
            const camp = E_Camp.Right;
            if (enemyType === E_ArenaPlayerType.Player) {
                SDPlayer.getBattleData(rightPlayer, report, camp);
                SDPet.loadBattleData(rightPlayer, report, camp, rightPlayer.arena.getPetKeys(), rightPlayer.arena.getPetValues());
                rinfo.arenaRightScore = rightPlayer.arena.arenaScore;
            }
            else {
                SDMonster.addToBattleReport(report, enemy.monsterConfigId, camp);
                rinfo.arenaRightScore = enemy.arenaScore;
            }
        }

        return report;
    }


    /**
     * 战斗校验
     * @param app 
     * @param session 
     * @param leftPlayer 
     * @param addLock
     * @param battleAttrs 
     * @param report 
     * @param record 
     * @param nowTime 
     * @returns 
     */
    public static async battleVerify(
        app: Application,
        session: FrontendOrBackendSession,
        leftPlayer: Player,
        getAddLock: GET_LOCK_LOAD_T,
        battleAttrs: number[],
        report: BattleReport,
        record: BattleRecords,
        nowTime: number
    ) {

        //道具是否充足
        {
            const free = CDArenaGlobal.getData(E_ArenaGlobal.FreeTime).value;
            const itemId = E_ItemID.ArenaBattleReel;
            if (leftPlayer.arena.dailyChallenge >= free) {
                if (leftPlayer.getItemNum(itemId) <= 0) {
                    const zt = TimerUtils.getDayZeroTime(nowTime);
                    const lzt = TimerUtils.getDayZeroTime(report.info.startTime);
                    if (zt === lzt) {   //目前只判定同一天的，不同天的理论上不应该出现，出现了也先不扣除
                        return {
                            c: E_MsgCode.BattleVerifyError,
                            i: report.battleId
                        }
                    }
                }
                else {
                    SDItem.updateItemNum(leftPlayer, itemId, -1, nowTime);    //消耗道具
                }
            }
        }

        // 挑战对象是否在挑战榜里
        const enemy: ArenaRankPlayer = leftPlayer.arena.getEnemy(report.info.enemyId);
        if (!enemy) {
            return {
                c: E_MsgCode.ArenaEnemyNotInList,
                i: report.info.enemyId
            }
        }

        //存储战斗
        await SDBattle.saveBattle(app, session, battleAttrs, report, record);

        const win = battleAttrs[E_BattleAttr.WinCamp] === E_Camp.Left;

        if (!leftPlayer.arena.join) {
            const activityId = CDArenaGlobal.getData(E_ArenaGlobal.ActivityID).value;
            const activityStatus = SDActivity.getOpenStatus(leftPlayer, activityId, report.info.startTime);
            leftPlayer.arena.join = true;
            leftPlayer.arena.joinRankStartTime = activityStatus.startTime;
        }

        leftPlayer.arena.dailyChallenge++;
        leftPlayer.arena.challengeActive++;

        //计算分数
        let scrollUpdateV = 0;
        {
            const limitScore = CDArenaGlobal.getData(E_ArenaGlobal.LimitScore).value;
            const ds = report.info.arenaLeftScore - report.info.arenaRightScore;
            scrollUpdateV = Math.floor(limitScore / (1 + Math.pow(10, (win ? ds : -ds) / 400)));
        }

        //掉落
        const dropId = CDArenaGlobal.getData(win ? E_ArenaGlobal.WinReward : E_ArenaGlobal.LoseReward).value;
        const dropInfo = SDDrop.givePlayerDefaultDrop(leftPlayer, dropId);
        const arenaStartTime = this.getCurrentArenaStartTime(leftPlayer, report.info.startTime);

        //添加进记录
        {
            let bm = leftPlayer.arena.getHistory(arenaStartTime);
            if (!bm) {
                bm = ArenaBattleHistory.create();
                bm.startTime = arenaStartTime;
                leftPlayer.arena.putHistory(arenaStartTime, bm);
            }
            bm.putBattle(report.info.startTime, report.battleId);
        }

        const leftScoreOld = leftPlayer.arena.arenaScore;
        const leftRankIdxOld = await this.getRankIndex(app, session, leftPlayer.server.serverId, leftPlayer);

        let rightScoreOld = 0;
        let rightRankIdxOld = -1;
        let rightPlayer: Player = null;

        //被挑战方
        if (report.info.enemyType === E_ArenaPlayerType.Player) {
            const rightPlayerInfo = DBInfo.create().init(E_DBType.Player, report.info.enemyId);
            const success = await getAddLock()(rightPlayerInfo);
            if (!success) {
                rightPlayerInfo.destroy();
                return {
                    c: E_MsgCode.PlayerNotFind,
                    i: rightPlayer.playerId
                }
            }

            if (rightPlayerInfo.classData && rightPlayerInfo.dbJsonData) {
                DBUtils.parse(rightPlayerInfo);
            }
            rightPlayer = rightPlayerInfo.classData;

            //获取排行，需要在更新得分之前
            rightRankIdxOld = await this.getRankIndex(app, session, rightPlayer.server.serverId, rightPlayer);
            rightScoreOld = rightPlayer.arena.arenaScore;

            if (!rightPlayer.playerInfo.online) {
                await this.processLogin(app, session, rightPlayer);
            }

            //更新得分
            if (scrollUpdateV !== 0 || rightRankIdxOld < 0) {
                const v = Math.max(0, rightScoreOld + (win ? -scrollUpdateV : scrollUpdateV));
                if (v !== rightPlayer.arena.arenaScore) {
                    rightPlayer.arena.arenaScore = v;
                }
                await this.updateRankSet(app, session, rightPlayer);
            }

            //添加进记录
            {
                let bm = rightPlayer.arena.getHistory(arenaStartTime);
                if (!bm) {
                    bm = ArenaBattleHistory.create();
                    bm.startTime = arenaStartTime;
                    rightPlayer.arena.putHistory(arenaStartTime, bm);
                }
                bm.putBattle(report.info.startTime, report.battleId);
            }

            if (!rightPlayer.arena.join) {
                rightPlayer.arena.join = true;       //被动参加了
                rightPlayer.arena.joinRankStartTime = leftPlayer.arena.joinRankStartTime;
            }
            rightPlayer.arena.challengeNative++;
        }

        //更新排行榜分数
        if (scrollUpdateV !== 0 || leftRankIdxOld < 0) {
            const v = Math.max(0, leftScoreOld + (win ? scrollUpdateV : -scrollUpdateV));
            if (v !== leftPlayer.arena.arenaScore) {
                leftPlayer.arena.arenaScore = v;
            }
            await this.updateRankSet(app, session, leftPlayer);
        }

        //存储记录
        let recordContent: string = null;
        {
            const ar = ArenaRecord.create();
            ar.battleId = report.battleId;
            ar.time = report.info.startTime;
            ar.enemyType = report.info.enemyType;
            ar.winCamp = battleAttrs[E_BattleAttr.WinCamp];

            //自己
            leftPlayer.arena.rankIndex = await this.parseRecordPlayer(app, session, leftPlayer, ar.leftPlayer, E_ArenaPlayerType.Player, leftScoreOld, leftRankIdxOld);
            //敌方
            if (report.info.enemyType === E_ArenaPlayerType.Player) {
                rightPlayer.arena.rankIndex = await this.parseRecordPlayer(app, session, rightPlayer, ar.rightPlayer, ar.enemyType, rightScoreOld, rightRankIdxOld);
            }
            else {
                this.parseRecordNpc(enemy, ar.rightPlayer, ar.enemyType, rightScoreOld, rightRankIdxOld);
            }

            recordContent = ar.stringify(true);
            ar.destroy();

            const dbInfo = DBInfo.create().init(E_DBType.CommonRecord, E_DBRecordType.ArenaBattle, report.battleId, recordContent);
            const success = await DBUtils.save(app, session, dbInfo);
            dbInfo.destroy();

            if (!success) {
                return {
                    c: E_MsgCode.ArenaBattleRecordSaveFaild,
                    i: report.battleId
                }
            }
        }

        //任务统计
        SDMission.addSaveEventCount(leftPlayer, E_MissionEventType.ARENA_FIGHT_TIMES, 1);

        //自动刷新一次
        await this.refreshPlayer(app, session, leftPlayer);

        //
        return {
            c: 0,
            drop: dropInfo,
            arena_record: recordContent
        };
    }


    /**
     * 处理记录玩家
     * @param app 
     * @param session
     * @param player 
     * @param recordPlayer 
     * @param playerType 
     * @param oldRankScore 
     * @param oldRankIndex 
     */
    private static async parseRecordPlayer(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        recordPlayer: ArenaRecordPlayer,
        playerType: E_ArenaPlayerType,
        oldRankScore: number,
        oldRankIndex: number
    ) {

        const newIdx = await this.getRankIndex(app, session, player.server.serverId, player);
        recordPlayer.arenaScoreUpdate = player.arena.arenaScore - oldRankScore;
        recordPlayer.rankIndexUpdate = newIdx - oldRankIndex;

        const rpp = recordPlayer.player;
        rpp.playerType = playerType;
        rpp.snapshot.parse(player);
        rpp.arenaScore = oldRankScore;
        rpp.rankIndex = oldRankIndex;
        rpp.fightScore = this.getFightScore(player);

        return newIdx;
    }


    /**
    * 处理记录npc
    * @param arp 
    * @param recordPlayer 
    * @param playerType 
    * @param oldRankScore 
    * @param oldRankIndex 
    */
    private static async parseRecordNpc(
        arp: ArenaRankPlayer,
        recordPlayer: ArenaRecordPlayer,
        playerType: E_ArenaPlayerType,
        oldRankScore: number,
        oldRankIndex: number
    ) {

        recordPlayer.arenaScoreUpdate = 0
        recordPlayer.rankIndexUpdate = 0;

        const rpp = recordPlayer.player;
        rpp.playerType = playerType;
        rpp.snapshot.parse(arp.snapshot);
        rpp.arenaScore = oldRankScore;
        rpp.rankIndex = oldRankIndex;
        rpp.fightScore = arp.fightScore;
    }
}