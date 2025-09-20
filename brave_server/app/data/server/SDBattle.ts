import { Application, FrontendOrBackendSession, getLogger } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { ITimer } from "../../api/timer/ITimer";
import { Battle } from "../../battle/Battle";
import { ExceptionUtils } from "../../utils/ExceptionUtils";
import { GET_LOCK_LOAD_T } from "../../utils/LockerUtils";
import { DBInfo } from "../database/DBInfo";
import { DBUtils } from "../database/DBUtils";
import { E_BattleReportType } from "../defs/battle/E_BattleReportType";
import { E_GameBaseAttr } from "../defs/com/E_GameBaseAttr";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_DBType } from "../defs/data_base/E_DBType";
import { E_PrayEffectType } from "../defs/lord/E_PrayEffectType";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { E_BattleAttr } from "../defs/server_fight/E_BattleAttr";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { CDPowerCalculation } from "../excel/CDPowerCalculation";
import { CDStage } from "../excel/CDStage";
import { CEMath } from "../excel_extend/CEMath";
import { BattleActorInitValue } from "../struct/BattleActorInitValue";
import { BattleDatabase } from "../struct/BattleDatabase";
import { BattleInitValue } from "../struct/BattleInitValue";
import { BattleRecords } from "../struct/BattleRecords";
import { BattleReport } from "../struct/BattleReport";
import { BattleReportRole } from "../struct/BattleReportRole";
import { Player } from "../struct/Player";
import { SDActivity } from "./SDActivity";
import { SDArena } from "./SDArena";
import { SDMonster } from "./SDMonster";
import { SDPet } from "./SDPet";
import { SDPlayer } from "./SDPlayer";
import { SDPray } from "./SDPray";
import { SDRandomEvent } from "./SDRandomEvent";
import { SDStage } from "./SDStage";
import { SDTrainTower } from "./SDTrialTower";
import { SDWorldBoss } from "./SDWorldBoss";


/**
 * 数据-战斗
 */
export abstract class SDBattle {


    /**
     * 从基础属性获取指定的属性值
     * @param type 
     * @param fromList 
     */
    public static getAttrByBaseAttrs(type: E_GameBaseAttr, fromList: number[]): number {
        let basev = fromList[type] || 0;
        let addv = 0;

        switch (type) {
            case E_GameBaseAttr.phyAtk:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.phyAtkPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.fireAtk:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.fireAtkPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.iceAtk:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.iceAtkPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.lightAtk:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.lightAtkPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.hp:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.hpPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.mana:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.manaPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.hpRegen:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.hpRegenPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.manaRegen:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.manaRegenPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.dribbleRegen:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.dribbleRegenPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.dodgeRegen:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.dodgeRegenPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.critRegen:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.critRegenPercent, fromList) / 10000;
                break;
            case E_GameBaseAttr.blockRegen:
                addv = basev * this.getAttrByBaseAttrs(E_GameBaseAttr.blockRegenPercent, fromList) / 10000;
                break;
        }

        return Math.floor(basev + addv);
    }


    /**
     * 获取战力值
     * @param list 
     */
    public static getFightScore(list: number[]): number {
        if (!list || 0 === list.length) {
            return 0;
        }
        let score = 0;
        for (let i = 0, len = list.length; i < len; i++) {
            if (!list[i]) {
                continue;
            }
            const idx = CEMath.getExcelTypeByGameAttrType(i);
            const config = CDPowerCalculation.getData(idx);
            if (!config) {
                continue;
            }
            score += config.power * list[i];
        }
        return score;
    }


    /**
     * 需要杀的怪物数量
     * @param player 
     * @param config 
     * @returns 
     */
    public static getStageMonsterNum(player: Player, config: CDStage): number {
        let v = config.monsterNum;

        //祝福减少的关卡数量
        if (v > 0) {
            const percent = SDPray.getEffectByType(player, E_PrayEffectType.DelChapterMonsterNum);
            if (0 !== percent) {
                v -= Math.floor(percent * v / 100) || 1;
                if (v <= 0) {
                    v = 1;
                }
            }
        }

        return v;
    }


    /**
     * 获取战斗初始值
     * @param battle 
     * @returns 
     */
    public static getBattleInitValue(battle: Battle): BattleInitValue {
        const initv = BattleInitValue.create();
        const list = battle.actorList;

        for (let i = 0, len = list.length; i < len; i++) {
            const aiv = BattleActorInitValue.create();
            const id = list[i].actorId;
            initv.putInit(id, aiv);

            aiv.hp = list[i].hpMax.getV().floor().toNumber();
            aiv.mana = list[i].manaMax.getV().floor().toNumber();
        }

        return initv;
    }


    //client-export-end (客户端以下代码不导出)


    /**
     * 请求战斗
     * @param app 
     * @param session 
     * @param player 
     * @param reportType 
     * @param enemyType 
     * @param enemyId 
     * @param replayId 
     * @param runInClient 
     * @returns 
     */
    public static async report(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        reportType: E_BattleReportType,
        enemyType: number,
        enemyId: number,
        replayId: number,
        runInClient: boolean
    ) {
        //主线事件会被随机事件打断
        if (reportType === E_BattleReportType.MainStage) {
            const stageInfo = player.randomEvent.stageInfo;
            if (stageInfo.eventId > 0) {
                reportType = E_BattleReportType.RandomEvent;
            }
        }

        const nowTime = ITimer.getServerTime();
        let report: BattleReport = null;

        switch (reportType) {
            case E_BattleReportType.MainStage:
                report = SDStage.battleReport(player, reportType);
                break;

            case E_BattleReportType.TrialTower:
                report = SDTrainTower.battleReport(player, reportType);
                break;

            case E_BattleReportType.RandomEvent:
                report = SDRandomEvent.battleReport(player, reportType, nowTime);
                break;

            case E_BattleReportType.WorldBoss:
                report = await SDWorldBoss.battleReport(app, player, reportType, nowTime);
                break;

            case E_BattleReportType.Arena:
                report = await SDArena.battleReport(app, session, player, enemyType, enemyId);
                break;

            case E_BattleReportType.Replay:
                {
                    const r = await this.loadBattle(app, session, replayId);
                    if (r) {
                        return r;
                    }
                }
                break;

            default:
                break;
        }

        if (!(report instanceof BattleReport)) {
            return report;
        }

        report.runInClient = runInClient;

        report.info.playerId = player.playerId;
        report.info.startTime = nowTime;
        report.info.reportType = reportType;

        //分配战斗id等
        const msg = report.stringify(true);
        report.destroy();

        let battleId = 0;
        let initStrv: string = null;

        if (runInClient) {
            battleId = await app.rpc.battle.ServerBattleRemote.newBattleId(session);
        }
        else {
            const [id, initv] = runInClient ? null : await app.rpc.battle.ServerBattleRemote.addBattle(session, msg);
            battleId = id;
            initStrv = initv;
        }

        //返回信息
        return {
            c: 0,
            reportType: reportType,
            battle_id: battleId,
            report: msg,
            initv: initStrv
        };
    }


    /**
     * 正常的关卡战斗
     * @param player 
     * @param reportType
     * @param stageId 
     * @param killed 
     * @returns 
     */
    public static commonStage(
        player: Player,
        reportType: E_BattleReportType,
        stageId: number,
        killed: number
    ): any {

        //没有关卡配置
        const stageConfig: CDStage = CDStage.getData(stageId);
        if (!stageConfig) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.StageConfigNotFind,
                reportType: reportType,
                i: stageId
            });
        }

        //处理战斗
        let isBoss = false;
        let monsterId = 0;

        //怪物信息
        {
            const needKillMonsterNum = SDBattle.getStageMonsterNum(player, stageConfig);
            isBoss = needKillMonsterNum <= killed;
            if (isBoss) {
                monsterId = stageConfig.boss;                   //打boss
            }
            else {
                const idx = MathUtils.random(0, stageConfig.monsters.length - 1);
                monsterId = stageConfig.monsters[idx];          //打小怪
            }
        }

        //怪物配置
        const monster = SDMonster.getBattleData(monsterId);
        if (!monster) {
            if (isBoss) {
                //boss没配置
                getLogger('excel').warn('stage boss config not find. monster id = ' + monsterId + '.');
                const idx = MathUtils.random(0, stageConfig.monsters.length - 1);
                monsterId = stageConfig.monsters[idx];
                isBoss = false;
            }
            else {
                //小怪没配置
                getLogger('excel').warn('stage monster config not find. monster id = ' + monsterId + '.');
                monsterId = stageConfig.boss;
                isBoss = true;
            }
        }

        const report = this.commonMonster(player, reportType, stageId, killed, monster ? monster : monsterId, isBoss);

        return report;
    }


    /**
     * 正常打怪
     * @param player 
     * @param reportType 
     * @param stageId 
     * @param killed 
     * @param monster 内部引用，外部不要释放
     * @param isBoss 
     * @returns 
     */
    public static commonMonster(
        player: Player,
        reportType: E_BattleReportType,
        stageId: number,
        killed: number,
        monster: number | BattleReportRole,
        isBoss: boolean
    ): any {

        const md = (monster instanceof BattleReportRole) ? monster : SDMonster.getBattleData(monster);

        //没有怪物
        if (!md) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.MonsterConfigNotFind,
                reportType: reportType,
                i: monster
            });
        }

        const report = BattleReport.create();

        //进入战斗
        {
            //自己
            {
                const camp = E_Camp.Left;
                SDPlayer.getBattleData(player, report, camp);
                SDPet.loadBattleData(player, report, camp, player.petManager.getFightingKeys(), player.petManager.getFightingValues());
            }

            //敌方
            SDMonster.addToBattleReport(report, md, E_Camp.Right);
        }

        //战场信息
        const rinfo = report.info;
        {
            rinfo.stageId = stageId;
            rinfo.killCount = killed;
            rinfo.monsterId = md.actor.configId;
            rinfo.isBoss = isBoss;
        }

        return report;
    }


    /**
     * 是否可以进入下一关卡
     * @param player 
     * @param reportType 
     * @param nextConfig 
     * @returns 
     */
    public static canEnterNextStage(
        player: Player,
        reportType: E_BattleReportType,
        nextConfig: CDStage
    ): boolean {

        let ok = false;

        do {
            //进入下一章节
            if (!nextConfig) {
                break;
            }

            //关卡配置类型
            if (nextConfig.type !== reportType) {
                break;
            }

            //未解锁
            if (nextConfig.unlockLevel > player.playerInfo.level) {
                break;
            }

            //需要活动才开启
            if (nextConfig.checkActivityID > 0
                && !SDActivity.isOpen(player, nextConfig.checkActivityID)) {
                break;
            }

            ok = true;

        } while (false);

        return ok;
    }


    /**
     * 结算战斗
     * @param app 
     * @param session 
     * @param battleAttrs 
     * @param report 
     * @param record
     * @returns 
     */
    public static async verifyBattle(
        app: Application,
        session: FrontendOrBackendSession,
        battleAttrs: number[],
        report: BattleReport,
        record: BattleRecords
    ) {
        //校验
        {
            const success = await this.verifyNormal(app, session, battleAttrs, report, record);
            if (!success) {
                return {
                    c: E_MsgCode.BattleVerifyError,
                    i: report.battleId
                }
            }
        }

        //
        return await SDPlayer.lockSelfProcess(app, session, async (player: Player, newDBList: DBInfo[], getAddLock: GET_LOCK_LOAD_T) => {

            const nowTime = ITimer.getServerTime();
            const reportType = battleAttrs[E_BattleAttr.REPORT_TYPE];
            let result: any = null; //约定string返回就是掉落，其他的自定义

            switch (reportType) {
                case E_BattleReportType.MainStage:
                    result = await SDStage.battleVerify(app, session, player, battleAttrs, report, nowTime);
                    break;

                case E_BattleReportType.TrialTower:
                    result = await SDTrainTower.battleVerify(app, session, player, battleAttrs, report);
                    break;

                case E_BattleReportType.RandomEvent:
                    result = SDRandomEvent.battleVerify(player, battleAttrs, report, nowTime);
                    break;

                case E_BattleReportType.WorldBoss:
                    result = await SDWorldBoss.battleVerify(app, session, player, battleAttrs, report);
                    break;

                case E_BattleReportType.Arena:
                    result = await SDArena.battleVerify(app, session, player, getAddLock, battleAttrs, report, record, nowTime);
                    break;

                case E_BattleReportType.Replay:
                    //战斗记录不需要验证
                    break;

                default:
                    break;
            }

            if (result === false) {
                return {
                    c: E_MsgCode.BattleVerifyError,
                    i: report.battleId
                }
            }

            if (typeof (result) === 'object' && result.c !== 0) {
                return result;
            }

            //广播事件
            {
                const stageConfig = CDStage.getData(report.info.stageId);
                if (stageConfig.message > 0) {
                    //TODO
                }
            }

            //已带返回信息
            if (typeof (result) === 'object') {
                return result;
            }

            //默认返回是掉落信息
            return {
                c: 0,
                drop: result
            }
        }, 0, false, E_GameConfig.LOCK_DELAY * 2, E_GameConfig.LOCK_DURACTION * 2);     //延长时间
    }



    /**
     * 常规战斗验证
     * @returns 
     */
    public static async verifyNormal(
        app: Application,
        session: FrontendOrBackendSession,
        battleAttrs: number[],
        report: BattleReport,
        record: BattleRecords
    ) {

        //TODO

        return true;
    }


    /**
     * 保存战斗记录
     * @param app 
     * @param session 
     * @param battleAttrs 
     * @param report 
     * @param record 
     */
    public static async saveBattle(
        app: Application,
        session: FrontendOrBackendSession,
        battleAttrs: number[],
        report: BattleReport,
        record: BattleRecords) {

        const bd = BattleDatabase.create();
        bd.report.parse(report.stringify(true));
        bd.record.parse(record.stringify(true));

        const result = bd.result;
        result.winCamp = battleAttrs[E_BattleAttr.WinCamp];
        result.useTime = battleAttrs[E_BattleAttr.PassTime];

        const dbInfo = DBInfo.create().init(E_DBType.Battle, report.battleId, 0, bd.stringify(true));
        const success = await DBUtils.save(app, session, dbInfo);

        dbInfo.destroy();
        bd.destroy();

        if (!success) {
            getLogger('db').error('save faild. t = ' + E_DBType.Battle + ', k = ' + report.battleId + '.');
            return false;
        }

        return true;
    }


    /**
     * 载入战斗
     * @param app 
     * @param session 
     * @param battleId 
     */
    private static async loadBattle(
        app: Application,
        session: FrontendOrBackendSession,
        battleId: number
    ) {
        const dbInfo = DBInfo.create().init(E_DBType.Battle, battleId);
        const success = await DBUtils.load(app, session, dbInfo);
        DBUtils.parse(dbInfo);

        const bd: BattleDatabase = dbInfo.classData;
        dbInfo.classData = null;
        dbInfo.destroy();

        if (!success) {
            return {
                c: E_MsgCode.SqlError
            };
        }
        if (!bd) {
            return {
                c: E_MsgCode.BattleRecordNotFound,
                i: battleId
            };
        }

        const reportType = bd.report.info.reportType;
        const report = bd.report.stringify(true);
        const records = bd.record.stringify(true);

        bd.destroy();

        //返回信息
        return {
            c: 0,
            reportType: reportType,
            battle_id: battleId,
            report: report,
            record: records
        };
    }
}