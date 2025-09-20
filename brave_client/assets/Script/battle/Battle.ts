
import Decimal from "decimal.js";
import { MyDecimal } from "../api/decimal/MyDecimal";
import { E_ArenaGlobal } from "../data/defs/arena/E_ArenaGlobal";
import { E_BattleReportType } from "../data/defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../data/defs/com/E_TimeConfig";
import { E_MathDepth } from "../data/defs/server_fight/E_ActorDp";
import { E_ActorType } from "../data/defs/server_fight/E_ActorType";
import { E_Camp } from "../data/defs/server_fight/E_Camp";
import { E_StageGlobal } from "../data/defs/stage/E_StageGlobal";
import { CDArenaGlobal } from "../data/excel/CDArenaGlobal";
import { CDStageGlobal } from "../data/excel/CDStageGlobal";
import { MyServer } from "../data/MyServer";
import { BattleRecordFrame } from "../data/struct/BattleRecordFrame";
import { BattleRecords } from "../data/struct/BattleRecords";
import { BattleReport } from "../data/struct/BattleReport";
import { BattleReportRole } from "../data/struct/BattleReportRole";
import { BattleActor } from "./BattleActor";
import { BattleD } from "./BattleD";
import { BattleRandomEvent } from "./BattleRandomEvent";
import { BattleRecord } from "./BattleRecord";
import { BattleUtils } from "./BattleUtils";
import { DmgProcess } from "./effects/DmgProcess";
import { ShieldProcess } from "./effects/ShieldProcess";


/**战斗逻辑更新间隔 */
export const BATTLE_LOGIC_DURACTION = Math.floor(1000 / 10);


/**
 * 战场
 */
export class Battle extends BattleD {

    /**当前执行的逻辑 */
    public static INS: Battle = null;

    /**战书 */
    public report: BattleReport = null;
    /**战斗记录 */
    public record = BattleRecords.create();
    /**成员 */
    public actorList: BattleActor[] = [];

    /**随机事件 */
    protected randomEvent: BattleRandomEvent = null;

    /**随机数种子 */
    public randomSeed = MyDecimal.ZERO;

    /**
     * 构造函数
     * @param report 
     */
    public constructor(
        report: BattleReport
    ) {

        super();
        this.report = report;
        this.battleId = report.battleId;
        this.randomSeed = new Decimal(this.battleId).add(report.info.startTime);

        DmgProcess.init();
        ShieldProcess.init();

        const reportType = report.info.reportType;
        this.REPORT_TYPE = reportType;

        switch (reportType) {
            case E_BattleReportType.WorldBoss:
                this.worldBossChallengeDuraction = CDStageGlobal.getData(E_StageGlobal.WorldBossChallengeDuraction).value;
                break;

            case E_BattleReportType.Arena:
                this.arenaChallengeDuraction = CDArenaGlobal.getData(E_ArenaGlobal.BattleTime).value * E_TimeConfig.Minute;
                break;

            default:
                break;
        }

        //左右玩家id
        for (let i = 0; i < E_Camp.EnumCount; i++) {
            const rs = report.getCamp(i);
            if (!rs) {
                continue;
            }

            const list = rs.getRoleValues();
            for (let j = 0, len = list.length; j < len; j++) {
                if (list[j].actor.actorType === E_ActorType.Player) {
                    if (i === E_Camp.Left) {
                       this.leftPlayerId = list[j].actor.configId;
                    }
                    else {
                        this.rightPlayerId = list[j].actor.configId;
                    }
                    break;
                }
            }
        }

        //随机事件
        if (reportType === E_BattleReportType.MainStage
            || reportType === E_BattleReportType.RandomEvent) {
            this.randomEvent = BattleRandomEvent.create();
        }

        this.startFight();
    }


    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        if (this.randomEvent) {
            this.randomEvent.destroy();
            this.randomEvent = null;
        }

        if (this.record) {
            this.record.destroy();
            this.record = null;
        }

        BattleUtils.destroyListItem(this.actorList);

        return super.destroy();
    }


    /**
     * 更新战场
     * @param dt 
     * @param frameTime
     */
    public update(
        dt: number,
        frameTime = BATTLE_LOGIC_DURACTION
    ): void {

        if (dt < 0) {
            return;
        }

        if (this.complete) {
            return;
        }

        //进入更新先给值
        Battle.INS = this;
        this.unUseTime += dt * this.playSpeed;

        const actorList = this.actorList;

        while (this.unUseTime >= frameTime) {

            this.unUseTime -= frameTime;
            this.passTime += frameTime;
            this.leftActorCount = 0;
            this.rightActorCount = 0;

            if (this.randomEvent) {
                this.randomEvent.update(MyServer.sdPlayer);
            }

            BattleUtils.updateListItem(actorList, frameTime);
            BattleUtils.processListItem(actorList);
            BattleUtils.lateUpdateListItem(actorList);
            BattleUtils.clearListDestroyedItem(actorList);

            this.checkFightComplete();
        }

        //置空，好检查错误
        Battle.INS = null;
    }


    /**
     * 检测战斗结束
     * @returns 
     */
    private checkFightComplete(): void {

        //有一方阵亡了
        if (this.leftActorCount === 0 || this.rightActorCount === 0) {
            this.campAllDeadTime = this.passTime;
            this.fightComplete(this.rightActorCount === 0);
            return;
        }

        //世界boss限时挑战
        if (this.REPORT_TYPE === E_BattleReportType.WorldBoss) {
            if (this.passTime >= this.worldBossChallengeDuraction) {
                this.fightComplete(true);
                return;
            }
        }

        if (this.REPORT_TYPE === E_BattleReportType.Arena) {
            //竞技场限时挑战
            if (this.passTime >= this.arenaChallengeDuraction) {
                const al = this.getLeftRole();
                const ar = this.getRightRole();
                const hpl = al.hp;
                const hpr = ar.hp;

                //当前血量
                if (hpl !== hpr) {
                    this.fightComplete(hpl > hpr);   //血量多的胜利
                    return;
                }

                //血量上限
                const aml = al.hpMax.getV();
                const amr = ar.hpMax.getV();
                if (aml !== amr) {
                    this.fightComplete(aml < amr);
                    return;
                }

                this.fightComplete(true);   //默认挑战者赢
                return;
            }
        }
    }


    /**
     * 获取记录入口
     */
    public getRecordFrame(): BattleRecordFrame {
        const t = this.passTime;
        let r = this.record.getFrame(t);
        if (!r) {
            r = BattleRecordFrame.create();
            this.record.putFrame(t, r);
        }
        return r;
    }


    /**
     * 开始战斗
     */
    protected startFight(): void {
        const last = Battle.INS;
        Battle.INS = this;

        const ks = this.report.getCampKeys();
        const vs = this.report.getCampValues();
        for (let i = 0, len = vs.length; i < len; i++) {
            const camp = ks[i];
            const brr = vs[i];
            const list = brr.getRoleValues();
            for (let j = 0, rl = list.length; j < rl; j++) {
                this.addActor(camp, list[j]);
            }
        }

        this.initBuff();
        this.initComplete();
        Battle.INS = last;
    }


    /**
     * 初始化buff
     * @returns 
     */
    private initBuff(): void {
        const playerActor = this.getLeftRole();
        const enemyActor = this.getRightRole();

        for (let i = 0; i < E_Camp.EnumCount; i++) {
            const camp = this.report.getCamp(i);
            const list = camp.getBuffList();
            if (!list) {
                continue;
            }

            const actor = i === E_Camp.Left ? playerActor : enemyActor;
            const level = actor.level;

            for (let j = 0, len = list.length; j < len; j++) {
                actor.addSkillByConfigId(list[j], level);
            }
        }
    }


    /**
     * 添加演员
     * @param camp 
     * @param role 
     * @returns 
     */
    protected addActor(
        camp: E_Camp,
        role: BattleReportRole
    ): BattleActor {

        const actor = new BattleActor(camp);
        this.actorList.push(actor);

        actor.level = role.actor.level;
        actor.configId = role.actor.configId;
        actor.actorType = role.actor.actorType;

        //属性
        const mathValues: number[] = role.getMathList();
        actor.addBaseAttrData(mathValues, E_MathDepth.Actor);

        //技能
        {
            const ks = role.getSkillKeys();
            const vs = role.getSkillValues();
            for (let i = 0, len = ks.length; i < len; i++) {
                actor.addSkillByConfigId(ks[i], vs[i]);
            }
        }

        return actor;
    }


    /**
    * 初始化完毕
    */
    protected initComplete(): void {
        const list = this.actorList;
        for (let i = list.length - 1; i >= 0; i--) {
            list[i].initComplete();
        }
    }


    /**
     * 获取演员
     * @param id 
     */
    public getActor(id: number): BattleActor {
        const list = this.actorList;
        for (let i = list.length - 1; i >= 0; i--) {
            const actor = list[i];
            if (actor
                && !actor.destroyed
                && actor.actorId === id) {
                return actor;
            }
        }
        return null;
    }


    /**
     * 玩家角色
     * @returns 
     */
    public getLeftRole(): BattleActor {
        const list = this.actorList;
        if (list) {
            for (let i = 0, len = list.length; i < len; i++) {
                const actor = list[i];
                if (actor
                    && !actor.destroyed
                    && actor.camp === E_Camp.Left
                    && actor.actorType !== E_ActorType.Pet) {
                    return actor;
                }
            }
        }
        return null;
    }


    /**
    * 对家角色
    * @returns 
    */
    public getRightRole(): BattleActor {
        const list = this.actorList;
        if (list) {
            for (let i = list.length - 1; i >= 0; i--) {
                const actor = list[i];
                if (actor
                    && !actor.destroyed
                    && actor.camp === E_Camp.Right
                    && actor.actorType !== E_ActorType.Pet) {
                    return actor;
                }
            }
        }
        return null;
    }


    /**
     * 战斗结束
     */
    public fightComplete(win: boolean): void {
        if (!win && this.REPORT_TYPE === E_BattleReportType.WorldBoss) {
            win = true;
        }
        this.complete = true;
        this.winCamp = win ? E_Camp.Left : E_Camp.Right;
        BattleRecord.battleComplete(win);
    }
}