
import Decimal from "decimal.js";
import { MyDecimal } from "../api/decimal/MyDecimal";
import { E_MathDepth } from "../data/defs/server_fight/E_ActorDp";
import { E_ActorType } from "../data/defs/server_fight/E_ActorType";
import { E_BattleConfig } from "../data/defs/server_fight/E_BattleConfig";
import { E_Camp } from "../data/defs/server_fight/E_Camp";
import { E_ProbabilityStatus } from "../data/defs/server_fight/E_ProbabilityStatus";
import { E_SkillTrigger } from "../data/defs/server_fight/E_SkillTrigger";
import { E_SkillType } from "../data/defs/server_fight/E_SkillType";
import { CDSkill } from "../data/excel/CDSkill";
import { Battle } from "./Battle";
import { BattleActor } from "./BattleActor";
import { BattleRecord } from "./BattleRecord";
import { BattleSkillD } from "./BattleSkillD";
import { BattleSkillEffect } from "./BattleSkillEffect";
import { BattleTrigger } from "./BattleTrigger";
import { BattleUtils } from "./BattleUtils";



/**
 * 技能
 */
export class BattleSkill extends BattleSkillD {

    /**归属者 */
    public actor: BattleActor = null;
    /**配置数据 */
    public config: CDSkill = null;


    public constructor(
        configId: number,
        level: number
    ) {
        super();
        this.skillId = ++Battle.INS.INC_SKILL_ID;
        this.level = level;
        this.loadConfig(configId);
    }


    /**释放 */
    public destroy(): boolean {

        if (this._destroyed) {
            return false;
        }

        this.actor.trigger.removeSkillTrigger(this);
        BattleUtils.clearDpSenderRecver(this.actor, this);

        this.actor = null;
        this.config = null;

        return super.destroy();
    }


    /**
     * 载入配置
     * @param configId 
     * @returns 
     */
    protected loadConfig(
        configId: number
    ): void {

        const config = CDSkill.getData(configId);
        if (!config) {
            console.error('找不到 Skill 配置数据：id = ' + configId);
            return;
        }

        this.config = config;

        //cd
        if (config.openCooldown > 0) {
            const openCooldown = new Decimal(config.openCooldown);
            this.initCD.addSender(E_MathDepth.Skill, () => {
                return openCooldown;
            });
        }

        if (config.cooldown > 0) {
            const cooldown = new Decimal(config.cooldown);
            this.releaseCD.addSender(E_MathDepth.Skill, () => {
                return cooldown;
            });
        }

        //耗蓝
        if (config.manaCost > 0) {
            const manaCost = new Decimal(config.manaCost);
            this.manaCost.addSender(E_MathDepth.Skill, () => {
                return manaCost;
            });
        }

        //TODO
        this.proprity = 1;
    }


    /**
     * 初始化结束
     */
    public initComplete(): void {
        //增加数值改变(许大佬说这个数值是用来显示，不参与计算了)
        // if (this.config.math !== 0) {
        //     this.actor.addCDMathData(this.config.math, E_MathDepth.Skill, this);
        // }

        //长状态类型
        if (BattleTrigger.isSkillEffectTrigger(this.config.triggerType)) {
            BattleSkillEffect.create(this.actor, this);
        }

        //初次cd
        this.CD = this.initCD.getV().floor().toNumber();
    }


    /**
     * 是否为连击技能
     * @returns 
     */
    public isDribbleSkill(): boolean {

        if (this.actor.dribbleNotDone) {
            return this.skillId === this.actor.dribbleSkillID;
        }

        return false;
    }


    /**
     * 是否可释放
     * @param checkCD 
     * @returns 
     */
    public canRelease(
        checkCD = true
    ): boolean {

        if (this.destroyed || !this.actor) {
            return false;
        }

        //死亡不能释放
        if (this.actor.bIsDead && !this.bCanReleaseWhenDead) {
            return false;
        }

        //眩晕
        if (MyDecimal.ONE.eq(this.actor.vertigo.getV())
            && this.config.type !== E_SkillType.Passive) {
            return false;
        }

        //非连击技能
        if (!this.isDribbleSkill()) {
            //cd中
            if (checkCD) {
                if (this.CD > 0) {
                    return false;
                }
            }
            //无mana
            const manaCost = this.manaCost.getV();
            const mana = this.actor.mana;
            if (manaCost.greaterThan(mana)) {
                return false;
            }
        }

        //无目标
        {
            const target = this.findReleaseTarget(!this.bCanReleaseToDeadTarget);
            if (!target) {
                return false;
            }
        }

        //己方角色死亡，宠物不继续攻击
        if (this.actor.actorType === E_ActorType.Pet) {
            const left = this.actor.camp === E_Camp.Left;
            const role = left ? Battle.INS.getLeftRole() : Battle.INS.getRightRole();
            if (!role || role.bIsDead) {
                return false;
            }
        }

        //判断概率
        {
            //TODO 是否每次都判断概率
            if (this.probabilityStatus === E_ProbabilityStatus.NoCheck) {
                const property = this.probability.getV();
                let cando = property.lessThanOrEqualTo(MyDecimal.ZERO);
                if (!cando) {
                    const r = BattleUtils.random();
                    const p = r.mul(E_BattleConfig.ProbabilityBase);
                    cando = property.lessThanOrEqualTo(p);
                }
                if (cando) {
                    this.probabilityStatus = E_ProbabilityStatus.Success;
                    this.probalilityFaildTimes = 0;
                }
                else {
                    this.probabilityStatus = E_ProbabilityStatus.Faild;
                    this.probalilityFaildTimes++;
                    return false;
                }
            }
        }

        return true;
    }


    /**
     * 查找释放目标
     * @param undead 
     * @returns 
     */
    public findReleaseTarget(
        undead = true
    ): BattleActor | BattleActor[] {

        const camp = this.actor.camp;
        const list = Battle.INS.actorList;

        for (let i = list.length - 1; i >= 0; i--) {
            const actor = list[i];
            if (!actor || actor.destroyed) {
                continue;
            }

            if (undead && actor.bIsDead) {
                continue;
            }

            //目前是其他立场的非宠物对象
            if (actor === this.actor
                || camp === actor.camp
                || E_ActorType.Pet === actor.actorType) {
                continue;
            }

            return actor;
        }

        return null;
    }


    /**
     * 释放技能
     * @param target 
     * @returns 
     */
    public release(
        target?: BattleActor | BattleActor[]
    ): boolean {

        //找目标
        if (!target) {
            target = this.findReleaseTarget(!this.bCanReleaseToDeadTarget);
            if (!target) {
                return false;
            }
        }

        //连击判断
        const dribble = this.isDribbleSkill();

        BattleRecord.releaseSkill(this, dribble);

        //进入连击
        if (dribble) {
            this.actor.dribbleNotDone = false;
            this.actor.dribbleCount++;
        }
        else {
            //cd重置
            let cd = this.releaseCD.getV();
            if (this.bReleaseOnce) {
                cd = new Decimal(Number.MAX_SAFE_INTEGER);       //随机事件的只触发一次
            }
            else if (this.config.type !== E_SkillType.Passive && cd.lessThanOrEqualTo(MyDecimal.ZERO)) {
                const defaultCD = new Decimal(800).add(BattleUtils.random().mul(200));
                this.releaseCD.addSender(E_MathDepth.Skill, () => {
                    return defaultCD;
                });
                cd = this.releaseCD.getV();
                console.error('技能cd为 0, configID = ' + this.config.id + '，设置为默认值 ' + defaultCD + ' ms.');
            }

            this.CD = cd.floor().toNumber();

            //需要蓝
            const manaCost = this.manaCost.getV().floor();
            if (!manaCost.eq(MyDecimal.ZERO)) {
                this.actor.setMana(manaCost.neg(), this);
            }
        }

        //起效果
        if (target instanceof BattleActor) {
            BattleSkillEffect.create(target, this);
        }
        else {
            for (let i = 0, len = target.length; i < len; i++) {
                BattleSkillEffect.create(target[i], this);
            }
        }

        //触发器
        this.actor.trigger.process(E_SkillTrigger.ST_400, this);
        if (this.config.type === E_SkillType.Active) {
            this.actor.trigger.process(E_SkillTrigger.ST_401, this.config.id);
        }

        return true;
    }


    /**
     * 更新
     * @param dt 
     */
    public update(
        dt: number
    ): void {

        if (this.destroyed) {
            return;
        }

        //cd
        if (dt > 0) {
            if (this.CD > 0) {
                this.CD -= dt;
                if (this.CD <= 0) {
                    this.CD = 0;
                    if (this.probability.getV().greaterThan(MyDecimal.ZERO)) {
                        this.probabilityStatus = E_ProbabilityStatus.NoCheck;
                    }
                }
            }
        }
    }


    /**
     * 处理
     * @returns 
     */
    public process(): void {

        //连击技能
        if (this.isDribbleSkill()) {
            if (MyDecimal.ONE.eq(this.actor.vertigo.getV())) {
                this.actor.clearDribble();
            }
        }

        //没有触发条件的
        if (this.config.triggerType === E_SkillTrigger.ST_0) {
            const cando = this.canRelease();
            if (cando) {
                const done = this.release();
                if (done && this.config.type === E_SkillType.Passive) {
                    this.CD = Number.MAX_SAFE_INTEGER;       //被动技能 + 没有触发条件的，只触发一次
                }
            }
        }
    }


    /**处理 */
    public lateUpdate(): void {

    }
}