import { Application, FrontendOrBackendSession, FrontendSession, getLogger } from "pinus";
import { HashMap } from "../../api/struct/HashMap";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { ExceptionUtils } from "../../utils/ExceptionUtils";
import { GET_LOCK_LOAD_T, LockerUtils } from "../../utils/LockerUtils";
import { DBInfo } from "../database/DBInfo";
import { DBUtils } from "../database/DBUtils";
import { E_ChatChannel } from "../defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../defs/chat/E_ChatParamNum";
import { E_ChatSenderType } from "../defs/chat/E_ChatSenderType";
import { E_GameBaseAttr } from "../defs/com/E_GameBaseAttr";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_Quality } from "../defs/com/E_Quality";
import { E_DBType } from "../defs/data_base/E_DBType";
import { E_EquipPos } from "../defs/equip/E_EquipPos";
import { E_ItemID } from "../defs/item/E_ItemID";
import { E_ItemType } from "../defs/item/E_ItemType";
import { E_LordGlobal } from "../defs/lord/E_LordGlobal";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { E_PetBelongType } from "../defs/pet/E_PetBelongType";
import { E_PlayerIncID } from "../defs/player/E_PlayerIncID";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { E_ActorType } from "../defs/server_fight/E_ActorType";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { E_SystemNotifyType } from "../defs/systems/E_SystemNotifyType";
import { E_TrainPos } from "../defs/train/E_TrainPos";
import { CDEquipment } from "../excel/CDEquipment";
import { CDEquipmentSuit, E_CDEquipmentSuit } from "../excel/CDEquipmentSuit";
import { CDItem } from "../excel/CDItem";
import { CDLordGlobal } from "../excel/CDLordGlobal";
import { CDLordTalent } from "../excel/CDLordTalent";
import { CDLordTraining, E_CDLordTraining } from "../excel/CDLordTraining";
import { CDMath } from "../excel/CDMath";
import { CDPet } from "../excel/CDPet";
import { CDSkill } from "../excel/CDSkill";
import { CDUnitLv } from "../excel/CDUnitLv";
import { CEMath } from "../excel_extend/CEMath";
import { BattleReport } from "../struct/BattleReport";
import { BattleReportCamp } from "../struct/BattleReportCamp";
import { BattleReportRole } from "../struct/BattleReportRole";
import { ChatMessage } from "../struct/ChatMessage";
import { Equip } from "../struct/Equip";
import { Player } from "../struct/Player";
import { PlayerSnapshot } from "../struct/PlayerSnapshot";
import { SDActivity } from "./SDActivity";
import { SDArena } from "./SDArena";
import { SDBattle } from "./SDBattle";
import { CHAT_RETURN_MSG_FLAG, SDChat } from "./SDChat";
import { SDDrop } from "./SDDrop";
import { SDEquip } from "./SDEquip";
import { SDHandUp } from "./SDHangUp";
import { SDItem } from "./SDItem";
import { SDLottery } from "./SDLottery";
import { SDMailBox } from "./SDMailBox";
import { SDMission } from "./SDMission";
import { SDPet } from "./SDPet";
import { SDPray } from "./SDPray";
import { SDRandomEvent } from "./SDRandomEvent";
import { SDRank } from "./SDRank";
import { SDRole } from "./SDRole";
import { SDServer } from "./SDServer";
import { SDShop } from "./SDShop";
import { SDSkill } from "./SDSkill";
import { SDStage } from "./SDStage";
import { SDSuits } from "./SDSuits";
import { SDTalent } from "./SDTalent";
import { SDTrainTower } from "./SDTrialTower";
import { SDWorldBoss } from "./SDWorldBoss";




/**
 * 数据-角色
 */
export abstract class SDPlayer {

    /**表名 */
    public static readonly REDIS_MAP_NAME = 'PLAYER_MAP';


    /**
     * 获取玩家spine
     * @returns 
     */
    public static getSpineUrl(player: Player): string {
        return 'role_01/role_01';
    }


    /**
     * 玩家战力
     * @param player 
     * @returns 
     */
    public static getFightScore(player: Player): number {

        const skillIdLevels = this.getPlayerSkillIdLevels(player, []);
        const list = this.getPlayerAttrs(player, skillIdLevels, [], E_PetBelongType.Fight);
        const score = SDBattle.getFightScore(list);

        return Math.floor(score);
    }


    /**
     * 查找对应配置id的装备
     * @param player 
     * @param configID 
     * @param justExist 
     * @param isWearOn 
     * @returns 
     */
    public static getEquipByConfigID(player: Player, configID: number, justExist = true, isWearOn = true): Equip[] | Equip | boolean {
        const equipConfig = CDEquipment.getData(configID);
        if (!equipConfig) {
            return justExist ? false : null;    //无配置
        }

        if (isWearOn) {
            const wearID = player.equipManager.getWear(equipConfig.group);
            if (!wearID) {
                return justExist ? false : null;    //没穿
            }

            const equip = player.equipManager.getEquip(wearID);
            if (configID !== equip.configId) {
                return justExist ? false : null;    //不一致
            }
            else {
                return justExist ? true : equip;    //穿了
            }
        }
        else {
            const vs = player.equipManager.getEquipValues();
            let list: Equip[] = null;

            for (let i = vs.length - 1; i >= 0; i--) {
                const equip = vs[i];
                if (configID !== equip.configId) {
                    continue;
                }
                if (justExist) {
                    return true;
                }
                if (!list) {
                    list = [];
                }
                list.push(vs[i]);
            }
            return justExist ? false : list;
        }
    }


    /**套装缓冲 */
    private static readonly GET_SUIT_MAP_TMP = new HashMap<number, number[]>();

    /**
    * 获取技能
    * @param player 
    * @param outList 
    * @returns 
    */
    public static getPlayerSkillIdLevels(
        player: Player,
        outList: number[] = []
    ): number[] {

        //普攻
        {
            //TODO 给角色一个普通攻击的技能
            outList.push(CDSkill.datas.getValues()[0].id, player.playerInfo.level);
        }

        //天赋
        {
            const ks = player.talent.getTalentLevelKeys();
            const vs = player.talent.getTalentLevelValues();
            for (let i = ks.length - 1; i >= 0; i--) {
                const config = CDLordTalent.getData(ks[i]);
                if (config && config.skillid > 0) {
                    outList.push(config.skillid, vs[i]);
                }
            }
        }

        //上阵宠物
        {
            const ks = player.petManager.getFightingKeys();
            for (let i = 0, len = ks.length; i < len; i++) {
                const pet = player.petManager.getPet(ks[i]);
                if (!pet) {
                    continue;
                }
                const config = CDPet.getData(pet.configId);
                if (!config) {
                    continue;
                }

                const skillList = config.passiveSkill;
                for (let j = 0, slen = skillList.length; j < slen; j++) {
                    if (skillList[j] > 0) {
                        outList.push(skillList[j], 1);    //TODO 被动技能默认1级，需要后续修改
                    }
                }
            }
        }

        //装备
        {
            const wearIDs = player.equipManager.getWearValues();
            for (let i = wearIDs.length - 1; i >= 0; i--) {
                const equip = player.equipManager.getEquip(wearIDs[i]);
                const equipConfig = SDEquip.getEquipConfig(equip);
                if (equipConfig && equipConfig.skill > 0) {
                    outList.push(equipConfig.skill, 1);   //TODO 被动技能默认1级，需要后续修改
                }
            }
        }

        //套装
        {
            const suits = SDSuits.getWearSuits(player, this.GET_SUIT_MAP_TMP);
            const ks = suits.getKeys();
            const vs = suits.getValues();
            for (let i = 0, len = ks.length; i < len; i++) {
                const suitWearLen = vs[i].length;
                const suitConfig = CDEquipmentSuit.getData(ks[i]);
                for (let j = E_CDEquipmentSuit.skill_1; j <= E_CDEquipmentSuit.skill_3; j++) {
                    if (SDSuits.isSuitSkillOpen(suitConfig, j - E_CDEquipmentSuit.skill_1, suitWearLen)) {
                        const skillID = suitConfig.getAttr(j);
                        outList.push(skillID, 1);         //TODO 被动技能默认1级，需要后续修改
                    }
                }
            }
        }

        return outList;
    }


    /**
    * 获取玩家详细属性，含宠物
    * @param player 
    * @param skillIDLevels 
    * @param outList 
    * @param petBelongType
    * @returns 
    */
    public static getPlayerAttrs(
        player: Player,
        skillIDLevels: number[],
        outList?: number[],
        petBelongType = E_PetBelongType.Fight
    ): number[] {

        outList = this.getPlayerBaseAttrs(player, skillIDLevels, outList);

        switch (petBelongType) {
            case E_PetBelongType.Arena:
                {
                    const ks = player.arena.getPetKeys();
                    for (let i = ks.length - 1; i >= 0; i--) {
                        SDPet.addPetBaseAttrs(player, ks[i], outList);
                    }
                }
                break;

            default:
                {
                    const ks = player.petManager.getPetKeys();
                    for (let i = ks.length - 1; i >= 0; i--) {
                        SDPet.addPetBaseAttrs(player, ks[i], outList);
                    }
                }
                break;
        }

        return outList;
    }


    /**
     * 获取玩家详细属性，不含宠物
     * @param player 
     * @param skillIDLevels 
     * @param outList 
     * @returns 
     */
    public static getPlayerBaseAttrs(
        player: Player,
        skillIDLevels: number[],
        outList?: number[],
    ): number[] {

        outList = outList || [];
        outList.length = E_GameBaseAttr.EnumCount;
        for (let i = 0, len = E_GameBaseAttr.EnumCount; i < len; i++) {
            outList[i] = 0;
        }

        //基础
        {
            const unitLvConfig = CDUnitLv.getData(player.playerInfo.level);
            if (unitLvConfig) {
                this.addMathConfig(CDMath.getData(unitLvConfig.math), outList);
            }
        }

        //训练
        {
            const train = player.train;
            //单部位
            for (let i = 0; i < E_TrainPos.EnumCount; i++) {
                const lv = train.getLevel(i);
                const config = CDLordTraining.getData(lv);
                if (config) {
                    const mathID: number = config.getAttr(E_CDLordTraining.math_1 + i);
                    this.addMathConfig(CDMath.getData(mathID), outList);
                }
            }
            //共鸣
            const lv = CDLordGlobal.getData(E_LordGlobal.ResonateMath).value;
            this.addMathConfig(CDMath.getData(lv + train.resonate), outList);
        }

        //装备
        {
            const em = player.equipManager;
            const wearIDs = em.getWearValues();
            for (let i = wearIDs.length - 1; i >= 0; i--) {
                const equip = em.getEquip(wearIDs[i]);
                SDEquip.addGameBaseAttr(equip, outList);
            }
        }

        SDPray.addMath(player, outList);                     //祝福
        SDTalent.addMath(player, outList);                   //天赋

        //其他待添加

        //技能增加的math
        if (skillIDLevels) {
            for (let i = 0, len = skillIDLevels.length; i < len; i += 2) {
                SDSkill.addGameBaseAttr(skillIDLevels[i], skillIDLevels[i + 1], outList, false);
            }
        }

        return outList;
    }


    /**
     * 添加属性值
     * @param config 
     * @param outList GameAttrType
     */
    public static addMathConfig(
        config: CDMath,
        outList: number[],
        ratio = 1
    ): void {
        if (!config || !outList) {
            return;
        }
        for (let i = 0, len = E_GameBaseAttr.EnumCount; i < len; i++) {
            const idx = CEMath.getExcelTypeByGameAttrType(i);
            outList[i] = (outList[i] || 0) + Math.floor(ratio * config.getAttr(idx));
        }
    }


    /**
    * 获取唯一性id
    * @param player 
    */
    public static getUniqueIndex(player: Player, type: E_PlayerIncID): number {
        const id = player.getIncId(type) + 1;
        player.putIncId(type, id);
        return id;
    }




    //client-export-end (客户端以下代码不导出)



    /** session 上放id的key*/
    public static readonly SESSION_KEY_PLAYER_ID = '_game_player_id_';


    /**
     * 获取uid
     * @param player 
     */
    public static getPlayerUId(player: Player | number): string {
        if (typeof (player) === 'number') {
            return player + '';
        }
        else {
            return player.playerId + '';
        }
    }


    /**
     * 主动通知
     * @param app 
     * @param session 
     * @param serverId
     * @param playerId 
     * @param nt 
     * @param msg 
     */
    public static async notify(
        app: Application,
        session: FrontendOrBackendSession,
        serverId: number,
        playerId: number,
        nt: E_SystemNotifyType,
        msg: string
    ) {
        const uid = SDPlayer.getPlayerUId(playerId);
        const sid = await app.rpc.mysys.SidMgr.getSid(session, uid);
        if (!sid) {
            return;
        }

        const channelName = SDChat.getTypeChannelName(E_ChatChannel.System, serverId, playerId);

        await app.rpc.chat.ChatServer.notify(
            session,
            channelName,
            'onPlayerNotify',
            {
                t: nt,
                msg: msg
            },
            serverId
        );
    }


    /**
     * 登录与新建通用处理
     * @param app 
     * @param session 
     * @param player 
     */
    private static async loginAndCreateComProcess(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        const uid = this.getPlayerUId(player);
        const sid = app.getServerId();
        const serverId = player.server.serverId;

        await app.rpc.mysys.SidMgr.add(session, uid, sid);
        await app.rpc.chat.ChatServer.addTypeOnLine(session, uid, sid, E_ChatChannel.Server, serverId, serverId);
        await app.rpc.chat.ChatServer.addTypeOnLine(session, uid, sid, E_ChatChannel.System, player.playerId, serverId);      //私人频道
        if (player.legion.legionId > 0) {
            await app.rpc.chat.ChatServer.addTypeOnLine(session, uid, sid, E_ChatChannel.Legion, player.legion.legionId, serverId);
        }
    }


    /**
     * 登陆计算
     * @param app 
     * @param session 
     * @param player 
     */
    public static async loginProcess(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {

        await this.loginAndCreateComProcess(app, session, player);

        const nowTime = ITimer.getServerTime();
        const info = player.playerInfo;

        info.lastLoginTime = info.loginTime;
        info.lastLogoutTime = info.logoutTime;

        info.loginTime = nowTime;
        info.logoutTime = 0;
        info.online = true;

        //服务器可能变化，比如合服或者gm命令修改
        {
            const sysPlayer = await SDServer.getSystemPlayer(app, session, player.server.serverId);
            player.server.createTime = sysPlayer.serverCreateTime;
            player.server.serverId = sysPlayer.serverId;
            player.server.serverName = sysPlayer.serverName;
            sysPlayer.destroy();
        }

        await SDTrainTower.processLogin(app, session, player);
        await SDWorldBoss.processLogin(app, player);
        SDMission.processLogin(app, player);
        SDTalent.processLogin(app, player);
        SDShop.processLogin(app, player);
        SDLottery.processLogin(app, player);
        SDActivity.processLogin(app, player);
        SDHandUp.processLogin(app, player);
        await SDArena.processLogin(app, session, player);
        SDRandomEvent.processLogin(app, player);
        SDMailBox.processLogin(app, player);        //最好放最后，可以避免无效邮件的下发

        if (TimerUtils.getDayZeroTime(info.lastLoginTime) !== TimerUtils.getDayZeroTime(info.loginTime)) {
            SDMission.addSaveEventCount(player, E_MissionEventType.LOGIN, 1);
        }

        //TODO 其他

    }


    /**
     * 登出
     * @param playerId 
     */
    public static async logoutProcess(
        app: Application,
        session: FrontendOrBackendSession,
        playerId: number
    ) {
        const logoutTime = ITimer.getServerTime();
        const success = await this.lockSelfProcess(
            app,
            session,
            async (player: Player) => {
                const uid = SDPlayer.getPlayerUId(player);
                const sid = app.getServerId();
                const serverId = player.server.serverId;

                await app.rpc.mysys.SidMgr.remove(session, uid);
                await app.rpc.chat.ChatServer.removeTypeOnline(session, uid, sid, E_ChatChannel.Server, serverId, serverId);
                await app.rpc.chat.ChatServer.removeTypeOnline(session, uid, sid, E_ChatChannel.System, player.playerId, serverId);
                if (player.legion.legionId > 0) {
                    await app.rpc.chat.ChatServer.removeTypeOnline(session, uid, sid, E_ChatChannel.Legion, player.legion.legionId, serverId);
                }

                const info = player.playerInfo;
                info.online = false;
                info.logoutTime = logoutTime;

                SDMission.processLogout(app, player, logoutTime);

                return true;
            },
            playerId
        );

        if (!success) {
            getLogger('sd').error('logoutProcess faild. id = ' + playerId + '.');
        }
    }


    /**
     * 获取角色信息
     * @param app 
     * @param session 
     * @param playerId 
     * @param nickname 
     * @param userId 
     * @param isLogin 
     * @returns 
     */
    public static async getPlayerById(
        app: Application,
        session: FrontendOrBackendSession,
        playerId: number,
        nickname: string,
        userId: number,
        isLogin = false
    ): Promise<string> {

        let jsonv: string = null;
        let isNewCreate = false;
        let uid = '';

        const success = await this.lockSelfProcess(
            app,
            session,
            async (p: Player, news: DBInfo[]) => {
                if (!p) {
                    if (isLogin && nickname && nickname.length > 0) {
                        //新建角色
                        p = await this.createNew(app, session, playerId, nickname, userId);
                        isNewCreate = true;
                    }
                    else {
                        return false;
                    }
                }

                //登陆计算
                if (isLogin && !isNewCreate) {
                    await SDPlayer.loginProcess(app, session, p);
                }

                uid = SDPlayer.getPlayerUId(p);
                jsonv = p.stringify(true);

                //新建的要保存
                if (isNewCreate) {
                    news.push(DBInfo.create().init(E_DBType.Player, p.playerId, 0, jsonv));
                }

                return true;
            },
            playerId,
            true
        );

        if (success) {
            if (isLogin && (session instanceof FrontendSession)) {
                //绑定
                session.bind(uid, (err: Error) => {
                    if (err) {
                        getLogger('connector').error('bind uid error, uid = ' + playerId + ', ' + err);
                    }
                });
                //离线监听
                session.on('closed', (closeSession: FrontendSession) => {
                    this.logoutProcess(app, closeSession, playerId);
                });
            }
        }
        else {
            if (isNewCreate) {
                return null;
            }
        }

        return jsonv;
    }


    /**
     * 锁住自己
     * @param app 
     * @param session 
     * @param cb 
     * @param playerId 
     * @param noExistProcess 
     * @param delay 
     * @param duration 
     * @returns 
     */
    public static async lockSelfProcess(
        app: Application,
        session: FrontendOrBackendSession,
        cb: ((player: Player, needSave: DBInfo[], getAddLock: GET_LOCK_LOAD_T) => Promise<any> | any),
        playerId = 0,
        noExistProcess = false,
        delay: number = E_GameConfig.LOCK_DELAY,
        duration: number = E_GameConfig.LOCK_DURACTION
    ): Promise<any> {

        //调试信息
        const useTime: any = {};

        //读取默认id
        if (!playerId) {
            playerId = Number(session.uid);
        }

        const chatMsgList: string[] = [];
        let msg = null;
        let processOK = false;
        let updateInfo: string = null;

        //锁住自己
        const success = await LockerUtils.process(
            app,
            session,
            [DBInfo.create().init(E_DBType.Player, playerId)],
            async (datas: DBInfo[], needSave: DBInfo[], getAddLock: GET_LOCK_LOAD_T) => {
                let jsonv: string = datas[0].dbJsonData;
                if (!jsonv && !noExistProcess) {
                    msg = {
                        c: E_MsgCode.PlayerNotFind,
                        i: playerId
                    };
                    return false;
                }

                //处理回调
                const player: Player = datas[0].classData;
                const backup = player ? player.clone() : null;
                const cbr = cb(player, needSave, getAddLock);
                msg = (cbr instanceof Promise || typeof (cbr as any)?.then === "function") ? (await cbr) : cbr;
                processOK = msg !== null && msg !== undefined && msg !== false;

                //用来处理有返回，但是失败的
                if (processOK && ExceptionUtils.isMsgHaveErrorInfo(msg)) {
                    processOK = false;
                    ExceptionUtils.removeMsgErrorInfo(msg);
                }

                //产生更新信息
                if (backup && processOK) {
                    const compareStartTime = useTime ? ITimer.getServerTime() : 0;
                    await SDServer.resetServerInfo(app, session, player);      //系统信息
                    updateInfo = player.getCompareInfo(backup);
                    if (useTime) {
                        useTime.compare = ITimer.getServerTime() - compareStartTime;
                    }
                }

                //快照更新
                if (processOK) {

                    const nowTime = ITimer.getServerTime();

                    //影响到其他玩家
                    if (needSave && needSave.length > 0) {
                        for (let i = 0; i < needSave.length; i++) {
                            const db = needSave[i];
                            if (!db.classData) {
                                continue;
                            }

                            //其他在线玩家被动更新
                            if (db.dbType === E_DBType.Player && db.mainKey !== playerId) {
                                //载入旧信息
                                let otherPlayerOld: Player = null;
                                try {
                                    if (db.dbJsonData) {
                                        otherPlayerOld = Player.create(db.dbJsonData);
                                    }
                                    else {
                                        const reloadInfo = DBInfo.create().init(E_DBType.Player, db.mainKey);
                                        const success = await DBUtils.load(app, session, reloadInfo);
                                        if (success) {
                                            otherPlayerOld = Player.create(reloadInfo.dbJsonData);
                                        }
                                        reloadInfo.destroy();
                                    }
                                }
                                catch {
                                }

                                //
                                const otherPlayer: Player = db.classData;
                                const snapshot = await this.saveSnapshot(app, session, nowTime, otherPlayer, otherPlayerOld);
                                needSave.push(snapshot);      //存储快照

                                if (otherPlayerOld) {
                                    await this.generateChatNotify(app, session, chatMsgList, nowTime, player, otherPlayerOld);
                                    if (otherPlayer.playerInfo.online) {
                                        const updatev = otherPlayer.getCompareInfo(otherPlayerOld);
                                        if (updatev) {
                                            SDPlayer.notify(app, session, otherPlayer.server.serverId, otherPlayerOld.playerId, E_SystemNotifyType.InfoUpdate, updatev);
                                        }
                                    }
                                    otherPlayerOld.destroy();
                                }
                            }
                        }
                    }

                    //快照存储-自己
                    if (player) {
                        await this.generateChatNotify(app, session, chatMsgList, nowTime, player, backup);
                        needSave.push(await this.saveSnapshot(app, session, nowTime, player, backup));
                    }

                    if (useTime) {
                        useTime.snapshotUpdate = ITimer.getServerTime() - nowTime;
                    }
                }

                if (backup) {
                    backup.destroy();
                }

                return processOK;
            },
            useTime,
            delay,
            duration
        );

        //成功 or 失败
        if (success || !processOK) {
            if (msg && (typeof (msg) === 'object')) {
                msg.useTime = useTime;
                if (updateInfo && updateInfo.length > 0) {
                    msg.uuu = updateInfo;
                }

                if (success && processOK) {
                    //广播
                    {
                        if (chatMsgList.length > 0) {
                            const list: string[] = msg[CHAT_RETURN_MSG_FLAG];
                            if (list) {
                                for (let i = 0; i < list.length; i++) {
                                    chatMsgList.push(list[i]);
                                }
                            }
                            msg[CHAT_RETURN_MSG_FLAG] = chatMsgList;
                        }
                        await this.notifyAllMsgs(app, session, msg);
                    }
                }
            }
            return msg;
        }

        //处理成功但是保存失败
        return {
            c: E_MsgCode.SaveTimeoutOrError,
            m: 'process faild.'
        };
    }


    /**
     * 广播信息
     * @param app 
     * @param session 
     * @param msg 
     * @returns 
     */
    private static async notifyAllMsgs(
        app: Application,
        session: FrontendOrBackendSession,
        msg: any
    ) {
        if (!msg[CHAT_RETURN_MSG_FLAG]) {
            return;
        }

        const chatMsg: string | string[] | ChatMessage | ChatMessage[] = msg[CHAT_RETURN_MSG_FLAG];
        delete msg[CHAT_RETURN_MSG_FLAG];

        //发送
        if (chatMsg instanceof Array) {
            for (let i = 0; i < chatMsg.length; i++) {
                try {
                    await SDChat.sendComplete(app, session, chatMsg[i]);
                }
                catch {
                    getLogger('chat').error('chat msg notify error.' + chatMsg[i]);
                }
            }
        }
        else {
            try {
                await SDChat.sendComplete(app, session, chatMsg);
            }
            catch {
                getLogger('chat').error('chat msg notify error.' + chatMsg);
            }
        }
    }


    /**
     * 产生广播信息
     * @param app 
     * @param session 
     * @param msgList 
     * @param nowTime 
     * @param player 
     * @param oldPlayer 
     */
    private static async generateChatNotify(
        app: Application,
        session: FrontendOrBackendSession,
        msgList: string[],
        nowTime: number,
        player: Player,
        oldPlayer: Player
    ) {
        if (!oldPlayer) {
            return;
        }

        //等级变化
        if (oldPlayer
            && oldPlayer.playerInfo.level !== player.playerInfo.level) {
            const chatMsg = await SDChat.getDefChatMessage(app, session, nowTime, E_ChatChannel.System, E_ChatSenderType.PlayerLevelUp, player);
            chatMsg.putParamNum(E_ChatParamNum.PlayerOldLevel, oldPlayer.playerInfo.level);
            chatMsg.putParamNum(E_ChatParamNum.PlayerNewLevel, player.playerInfo.level);
            chatMsg.putParamNum(E_ChatParamNum.ContentId, 2117);
            msgList.push(chatMsg.stringify(true));
            chatMsg.destroy();
        }
    }

    /**
     * 存储快照
     * @param app 
     * @param session 
     * @param nowTime 
     * @param player 
     * @param oldPlayer 
     * @returns 
     */
    private static async saveSnapshot(
        app: Application,
        session: FrontendOrBackendSession,
        nowTime: number,
        player: Player,
        oldPlayer?: Player
    ) {
        const snapshot = await this.createSnapshot(app, session, nowTime, player, oldPlayer);
        const info = DBInfo.create().init(E_DBType.PlayerSnapshot, player.playerId);
        info.dbJsonData = snapshot.stringify(true);
        snapshot.destroy();
        return info;
    }


    /**
    * 获取快照
    * @param app 
    * @param session 
    * @param nowTime 
    * @param player 
    * @param oldPlayer 
    * @returns 
    */
    private static async createSnapshot(
        app: Application,
        session: FrontendOrBackendSession,
        nowTime: number,
        player: Player,
        oldPlayer?: Player
    ) {

        const snapshot = PlayerSnapshot.create().parse(player);

        //装备特殊
        {
            const d1 = player.equipManager;
            const d2 = snapshot.equipManager;
            const ks = d1.getWearKeys();
            const vs = d1.getWearValues();
            for (let i = 0; i < vs.length; i++) {
                const equip = d1.getEquip(vs[i]);
                d2.putWearEquip(ks[i], equip.clone());
            }
        }

        //宠物特殊
        {
            const d1 = player.petManager;
            const d2 = snapshot.petManager;
            const ks = d1.getFightingKeys();
            for (let i = 0; i < ks.length; i++) {
                const pet = d1.getPet(ks[i]);
                d2.putFightingPet(ks[i], pet.clone());
            }
        }

        //属性更新
        {
            const skillIdLevels = this.getPlayerSkillIdLevels(player, []);
            const attributeList = this.getPlayerAttrs(player, skillIdLevels, [], E_PetBelongType.Fight);

            //属性
            {
                snapshot.clearAttributeMap();
                for (let i = 0, len = E_GameBaseAttr.EnumCount; i < len; i++) {
                    if (attributeList[i] !== 0) {
                        snapshot.putAttribute(i, attributeList[i]);
                    }
                }
            }

            //技能
            {
                snapshot.clearSkillMap();
                for (let i = 0, len = E_GameBaseAttr.EnumCount; i < len; i += 2) {
                    if (skillIdLevels[i + 1] !== 0) {
                        snapshot.putSkill(skillIdLevels[i], skillIdLevels[i + 1]);
                    }
                }
            }

            //战力
            {
                const newScore = SDBattle.getFightScore(attributeList);
                if (newScore !== player.playerInfo.fightScore) {
                    player.playerInfo.fightScore = newScore;
                    await SDRank.updateRank(app, session, player, SDRank.RANK_NAME_FightScore, newScore);
                }
            }
        }

        return snapshot;
    }


    /**
     * 创建新玩家
     * @param app 
     * @param playerId 
     * @param nickname 
     * @param userId 
     * @returns 
     */
    private static async createNew(
        app: Application,
        session: FrontendOrBackendSession,
        playerId: number,
        nickname: string,
        userId: number
    ) {

        const nowTime = ITimer.getServerTime();

        //服务器信息
        let serverId = 0;
        {
            const roleList = await SDRole.getUserRoleList(app, session, userId);
            const rl = roleList.getRoleList();
            for (let i = rl.length - 1; i >= 0; i--) {
                if (rl[i].playerId === playerId) {
                    serverId = rl[i].serverId;
                    break;
                }
            }
            roleList.destroy();
        }

        const player = Player.create();

        //服务器时间
        {
            const sysPlayer = await SDServer.getSystemPlayer(app, session, serverId);
            player.server.createTime = sysPlayer.serverCreateTime;
            player.server.createServerId = sysPlayer.serverId;
            player.server.serverId = sysPlayer.serverId;
            player.server.serverName = sysPlayer.serverName;
            sysPlayer.destroy();
        }

        //私有信息
        player.playerId = playerId;
        player.userId = userId;

        //基础信息
        {
            const info = player.playerInfo;
            info.createTime = nowTime;
            info.lastLoginTime = 0;
            info.lastLogoutTime = 0;
            info.loginTime = nowTime;
            info.logoutTime = 0;

            info.level = 1;
            info.profession = 1;
            info.nickname = nickname;
        }

        SDRandomEvent.createInit(player);
        await SDTrainTower.createInit(app, session, player);   //试练塔
        await SDWorldBoss.createInit(app, player);
        SDMission.createInit(app, player);
        SDTalent.createInit(app, player);
        SDShop.createInit(app, player);
        SDMailBox.createInit(app, player);
        SDLottery.createInit(app, player);
        SDActivity.createInit(app, player);
        await SDStage.createInit(app, session, player);
        SDHandUp.createInit(app, player);
        await SDArena.createInit(app, session, player);

        //默认新手资源
        SDDrop.givePlayerDefaultDrop(player, 10008);

        //默认在线处理
        await this.loginAndCreateComProcess(app, session, player);

        //TODO 登陆送的东西
        if (!(nickname.startsWith('t') && nickname.endsWith('t'))) {
            return player;
        }

        // 虚拟道具
        const keys = CDItem.datas.getKeys();
        for (let i = 0, len = keys.length; i < len; i++) {
            const config = CDItem.getData(keys[i]);
            if (config.itemType === E_ItemType.Consume || config.itemType === E_ItemType.Resouce) {
                if (keys[i] !== E_ItemID.Exp) {
                    player.putItemNum(keys[i], 100000);    //10w
                }
                else {
                    SDItem.updateItemNum(player, keys[i], 10000000, nowTime);
                }
            }
        }

        //装备
        {
            const count = 3;
            const vs = CDEquipment.datas.getValues();

            const maxCount = 500;
            let posHave: number[][] = [];
            let allCount = 0;

            for (let n = 0; n < count && allCount < maxCount; n++) {

                for (let i = 0; i < E_EquipPos.EnumCount; i++) {
                    posHave[i] = [];
                    for (let j = 0; j < E_Quality.EnumCount; j++) {
                        posHave[i][j] = 0;
                    }
                }

                for (let i = 0, len = vs.length; i < len && allCount < maxCount; i++) {
                    const config = vs[i];
                    if (posHave[config.group][config.color] > 1) {
                        continue;
                    }
                    if (!SDEquip.createNew(player, config.id, 1)) {
                        continue;
                    }
                    allCount++;
                    posHave[config.group][config.color]++;
                }
            }
        }

        //宠物
        {
            const ks = CDPet.datas.getKeys();
            for (let n = 0; n < 2; n++) {
                for (let i = ks.length - 1; i >= 0; i--) {
                    const pet = SDPet.createNew(player, ks[i]);
                    //上阵
                    const len = player.petManager.getFightingKeys().length;
                    if (len < 5) {
                        player.petManager.putFighting(pet.petId, len + 1);
                    }
                }
            }
        }

        return player;
    }


    /**
     * 获取战斗数据
     * @param player 
     * @param report 
     * @param camp 
     */
    public static getBattleData(
        player: Player,
        report: BattleReport,
        camp: E_Camp
    ): void {

        let brc = report.getCamp(camp);
        if (!brc) {
            brc = BattleReportCamp.create();
            brc.camp = camp;
            report.putCamp(camp, brc);
        }

        const brr = BattleReportRole.create();
        brr.roleId = brc.getRoleKeys().length;
        brc.putRole(brr.roleId, brr);

        //显示信息
        {
            const actor = brr.actor;
            actor.actorType = E_ActorType.Player;
            actor.level = player.playerInfo.level;
            actor.model = SDPlayer.getSpineUrl(player);
            actor.nickname = player.playerInfo.nickname;
            actor.configId = player.playerId;
        }

        //技能
        const skillIdLevels = SDPlayer.getPlayerSkillIdLevels(player, []);
        for (let i = 0, len = skillIdLevels.length; i < len; i += 2) {
            brr.putSkill(skillIdLevels[i], skillIdLevels[i + 1]);
        }

        //属性
        const mathValues = SDPlayer.getPlayerAttrs(player, skillIdLevels, [], E_PetBelongType.Fight);

        //存储结果
        {
            const dst = brr.getMathList();
            dst.length = mathValues.length;
            for (let i = 0, len = mathValues.length; i < len; i++) {
                dst[i] = mathValues[i];
            }
        }
    }
}