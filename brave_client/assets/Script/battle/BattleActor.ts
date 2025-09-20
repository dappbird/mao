
import Decimal from "decimal.js";
import { DPDecimal } from "../api/decimal/DPDecimal";
import { MyDecimal } from "../api/decimal/MyDecimal";
import { MathUtils } from "../api/math/MathUtils";
import { E_DPType } from "../api/struct/depth_priority/E_DPType";
import { HashMap } from "../api/struct/HashMap";
import { E_BattleReportType } from "../data/defs/battle/E_BattleReportType";
import { E_GameBaseAttr } from "../data/defs/com/E_GameBaseAttr";
import { E_MathDepth } from "../data/defs/server_fight/E_ActorDp";
import { E_ActorType } from "../data/defs/server_fight/E_ActorType";
import { E_BattleConfig } from "../data/defs/server_fight/E_BattleConfig";
import { E_Camp } from "../data/defs/server_fight/E_Camp";
import { E_SkillTrigger } from "../data/defs/server_fight/E_SkillTrigger";
import { BattleFightParam } from "../data/struct/BattleFightParam";
import { Battle } from "./Battle";
import { BattleActorD } from "./BattleActorD";
import { BattleRecord } from "./BattleRecord";
import { BattleSkill } from "./BattleSkill";
import { BattleSkillEffect } from "./BattleSkillEffect";
import { BattleTrigger } from "./BattleTrigger";
import { BattleUtils } from "./BattleUtils";
import { SE_Shield } from "./effects/SE_Shield";

/**加成比率 */
const DEFAULT_PERCENT_BASE = new Decimal(10000);


/**
 * 角色
 */
export class BattleActor extends BattleActorD {

    /**触发器 */
    public trigger = new BattleTrigger();
    /**技能 */
    public skillList: BattleSkill[] = [];
    /**buf */
    public effectMap: HashMap<number, BattleSkillEffect> = null;
    /**护盾列表 */
    public shieldList: SE_Shield[] = null;


    /**
     * 构造
     */
    public constructor(camp: E_Camp) {
        super();
        this.actorId = ++Battle.INS.INC_ACTOR_ID;
        this.camp = camp;
        this.initDpNums();
    }


    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        BattleUtils.destroyMapItem(this.effectMap);
        BattleUtils.destroyListItem(this.skillList);

        if (this.trigger) {
            this.trigger.destroy();
            this.trigger = null;
        }
        this.shieldList = null;

        return super.destroy();
    }


    /**
     * 初始化状态值监听
     */
    protected initDpNums(): void {

        this.initDpNumDefaultPercent();

        //只是标记是否
        this.vertigo.setDepthDpType(E_DPType.True);
        this.notDead.setDepthDpType(E_DPType.True);
        this.enemyHaveToDead.setDepthDpType(E_DPType.True);

        //5s hp mp 恢复时间
        {
            const v = new Decimal(E_BattleConfig.HpManaRecoverTime);
            this.hpRecoverTimeCD.addSender(E_MathDepth.Actor, () => {
                return v;
            }, this);
        }

        {
            const v = new Decimal(E_BattleConfig.HpManaRecoverTime);
            this.manaRecoverTimeCD.addSender(E_MathDepth.Actor, () => {
                return v;
            }, this);

        }

        //状态触发器
        this.hpMax.addRecver(E_MathDepth.JustForRecv, () => {
            this.trigger.process(E_SkillTrigger.ST_110);
            this.trigger.process(E_SkillTrigger.ST_111);
        }, this);
    }


    /**
     * 添加默认增强
     */
    protected initDpNumDefaultPercent(): void {

        this.addDpNumDefaultPercent(this.phyAtk, this.phyAtkPercent);
        this.addDpNumDefaultPercent(this.fireAtk, this.fireAtkPercent);
        this.addDpNumDefaultPercent(this.iceAtk, this.iceAtkPercent);
        this.addDpNumDefaultPercent(this.lightAtk, this.lightAtkPercent);

        this.addDpNumDefaultPercent(this.hpMax, this.hpPercent);
        this.addDpNumDefaultPercent(this.manaMax, this.manaPercent);
        this.addDpNumDefaultPercent(this.hpRegen, this.hpRegenPercent);
        this.addDpNumDefaultPercent(this.manaRegen, this.manaRegenPercent);

        this.addDpNumDefaultPercent(this.dribbleRegen, this.dribbleRegenPercent);
        this.addDpNumDefaultPercent(this.dodgeRegen, this.dodgeRegenPercent);
        this.addDpNumDefaultPercent(this.critRegen, this.critRegenPercent);
        this.addDpNumDefaultPercent(this.blockRegen, this.blockRegenPercent);
    }


    /**
     * 添加默认百分比影响
     * @param fromDp 
     * @param toDp 
     */
    protected addDpNumDefaultPercent(
        fromDp: DPDecimal,
        toDp: DPDecimal
    ): void {

        fromDp.addRecver(E_MathDepth.JustForRecv, () => {
            toDp.setRefresh(E_MathDepth.DefaultAdd);
            toDp.refresh();
        });

        toDp.addSender(E_MathDepth.DefaultAdd, () => {
            const basev = toDp.getV(E_MathDepth.Buf);
            const ratio = fromDp.getV();
            const v = basev.mul(ratio).div(DEFAULT_PERCENT_BASE);
            return v;
        });
    }


    /**
     * 初始化完毕
     */
    public initComplete(): void {

        this.addMaxVLimit(
            this.hpMax,
            () => {
                return this.hp;
            },
            (v: Decimal) => {
                this.hp = v;
            }
        );

        this.addMaxVLimit(
            this.manaMax,
            () => {
                return this.mana;
            },
            (v: Decimal) => {
                this.mana = v;
            }
        );

        //触发事件
        this.trigger.process(E_SkillTrigger.ST_100);
    }


    /**
     * 添加最大值限定
     * @param dpIdx 
     * @param attrIdx 
     */
    protected addMaxVLimit(
        dp: DPDecimal,
        getv: () => Decimal,
        setv: (v: Decimal) => void
    ): void {

        let lastMaxv = dp.getV();
        setv(lastMaxv);

        dp.addRecver(E_MathDepth.JustForRecv, () => {
            const maxv = dp.getV();
            if (lastMaxv.eq(maxv)) {
                return;
            }

            let curv = getv();
            if (curv.greaterThanOrEqualTo(lastMaxv)) {
                setv(maxv);
            }
            else {
                setv(curv.div(lastMaxv).mul(maxv).floor());
            }
            lastMaxv = maxv;

            //记录
            {
                const updatev = getv().sub(curv).toNumber();
                if (dp === this.hpMax) {
                    BattleRecord.updateHp(this, updatev, updatev, 0, null);
                }
                else if (dp === this.manaMax) {
                    BattleRecord.updateMana(this, updatev, updatev);
                }
            }
        }, this);
    }


    /**
     * 添加属性来源
     * @param mathValues 
     * @param depth 
     * @param caller 
     * @returns 
     */
    public addBaseAttrData(
        mathValues: number[],
        depth: E_MathDepth,
        caller: any = this
    ): void {
        for (let i = E_GameBaseAttr.None + 1, len = E_GameBaseAttr.EnumCount; i < len; i++) {
            const dp = this.getMathValueDecial(i);
            if (dp) {
                const v = new Decimal(mathValues[i]);
                dp.addSender(depth, () => {
                    return v;
                }, caller);
            }
        }
    }


    /**
     * 添加技能
     * @param configId 
     * @param level 
     */
    public addSkillByConfigId(
        configId: number,
        level: number
    ): BattleSkill {
        if (configId > 0 && level > 0) {
            const skill = new BattleSkill(configId, level);
            this.addSkill(skill);
            return skill;
        }
        return null;
    }


    /**
     * 添加技能
     * @param skill 
     */
    public addSkill(
        skill: BattleSkill
    ): void {

        if (!skill || skill.destroyed) {
            return;
        }
        skill.actor = this;

        const list = this.skillList;
        let idx = list.length;

        //优先级排序
        for (let i = 0; i < idx; i++) {
            if (list[i].destroyed) {
                continue;
            }
            if (list[i].proprity < skill.proprity) {
                idx = i;
                break;
            }
        }

        list[idx] = skill;
        skill.initComplete();
        this.trigger.addSkillTrigger(skill);
    }


    /**
     * 根据id获取技能
     * @param id 
     * @returns 
     */
    public getSkillById(
        id: number
    ): BattleSkill {

        const list = this.skillList;
        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].skillId === id) {
                return list[i];
            }
        }

        return null;
    }


    /**
     * 更新血量
     * @param hp 
     * @param skill 
     * @param fromHurt 
     * @param param 
     */
    protected updateHp(
        hp: Decimal,
        skill: BattleSkill,
        fromHurt: boolean,
        param: BattleFightParam
    ): void {

        const oldv = this.hp;
        this.hp = oldv.add(hp);

        //世界boss不会死亡，只统计数据
        if (hp.lessThan(MyDecimal.ZERO)
            && this.camp === E_Camp.Right
            && Battle.INS.REPORT_TYPE === E_BattleReportType.WorldBoss) {

            Battle.INS.monsterHurtCount += hp.neg().floor().toNumber();
            BattleRecord.updateMonsterHurtCount(Battle.INS.monsterHurtCount);

            if (this.hp.lessThanOrEqualTo(MyDecimal.ZERO)) {
                // console.warn('触发世界boss死不了');
                this.hp = MyDecimal.ONE;
            }
        }

        if (this.hp.lessThanOrEqualTo(MyDecimal.ZERO)) {
            this.hp = MyDecimal.ZERO;
            this.mayBeDead = true;
        }
        else {
            const maxv = this.hpMax.getV();
            if (this.hp.greaterThan(maxv)) {
                this.hp = maxv;
            }
            this.mayBeDead = false;
        }

        BattleRecord.updateHp(this, hp.toNumber(), this.hp.sub(oldv).toNumber(), fromHurt ? -1 : 1, param);

        if (!hp.eq(MyDecimal.ZERO)) {
            if (hp.lessThan(MyDecimal.ZERO)) {
                this.trigger.process(E_SkillTrigger.ST_202, hp.neg());
            }
            this.trigger.process(E_SkillTrigger.ST_110);
            this.trigger.process(E_SkillTrigger.ST_111);
        }

        //最终还是死了
        if (this.mayBeDead && this.hp.lessThanOrEqualTo(MyDecimal.ZERO)) {
            //免死
            if (MyDecimal.ONE.eq(this.notDead.getV())) {
                this.mayBeDead = false;
                this.hp = MyDecimal.ONE;
            }
            else {
                if (skill
                    && skill.actor !== this
                    && skill.actor.camp !== this.camp) {
                    skill.actor.trigger.process(E_SkillTrigger.ST_220, this);
                }

                BattleUtils.destroyMapItem(this.effectMap); //TODO 可能需要判断重生之类的，现在还没有的效果

                //需要在触发器后面
                this.bIsDead = true;
                this.removeTime = E_BattleConfig.DeadRemoveDelay;
                BattleRecord.actorDead(this);
            }
        }
    }


    /**
     * 伤害
     * @param hp > 0-伤害，<0-治疗了。。。 
     * @param skill 
     * @param finalv 
     * @param param 
     */
    public hurtHp(
        hp: Decimal,
        skill: BattleSkill,
        finalv = false,
        param?: BattleFightParam
    ): void {

        if (finalv) {
            hp = this.hp.sub(hp);
        }

        if (!hp.eq(MyDecimal.ZERO)) {
            this.updateHp(hp.neg(), skill, true, param);
            if (hp.greaterThan(MyDecimal.ZERO)) {
                this.trigger.process(E_SkillTrigger.ST_200);
                this.trigger.process(E_SkillTrigger.ST_201);
            }
        }
    }


    /**
     * 治疗
     * @param hp >0-治疗 <0-伤害
     * @param skill 
     * @param finalv 
     */
    public healHp(
        hp: Decimal,
        skill: BattleSkill,
        finalv = false
    ): void {

        if (finalv) {
            hp = hp.sub(this.hp);
        }
        this.updateHp(hp, skill, false, null);
    }


    /**
     * 设置魔法值
     * @param mana 
     * @param finalv 
     */
    public setMana(
        mana: Decimal,
        skill: BattleSkill,
        finalv = false
    ): void {

        const oldv = this.mana;
        if (finalv) {
            mana = mana.sub(oldv);
        }

        const maxv = this.manaMax.getV();
        const newv = MathUtils.clampDecial(oldv.add(mana), MyDecimal.ZERO, maxv);
        this.mana = newv;
        BattleRecord.updateMana(this, mana.toNumber(), newv.sub(oldv).toNumber());
    }


    /**
     * 拥有护盾
     * @returns 
     */
    public isHaveShield(): boolean {

        const list = this.shieldList;

        if (list) {
            for (let i = list.length - 1; i >= 0; i--) {
                if (list[i]
                    && !list[i].destroyed
                    && list[i].canRecvDmg()) {
                    return true;
                }
            }
        }

        return false;
    }


    /**
     * 清除连击信息
     */
    public clearDribble(): void {
        this.dribbleNotDone = false;
        this.dribbleCount = 0;
        this.dribbleSkillID = 0;
    }


    /**
     * 更新
     * @param dt 
     * @returns 
     */
    public update(
        dt: number
    ): void {

        if (this._destroyed) {
            return;
        }

        this.updateAttrs(dt);

        BattleUtils.updateListItem(this.skillList, dt);
        BattleUtils.updateMapItem(this.effectMap, dt);
    }


    /**
     * 更新自己的属性
     * @param dt 
     */
    protected updateAttrs(
        dt: number
    ): void {

        //间隔恢复
        this.hpRecoverTime += dt;
        this.manaRecoverTime += dt;

        //可移除判断
        if (!this.bCanRemove && this.removeTime > 0) {
            this.removeTime -= dt;
            if (this.removeTime <= 0) {
                this.bCanRemove = true;
                this.removeTime = 0;
            }
        }
    }


    /**
     * 处理 
     * @returns 
     */
    public process(): void {

        BattleUtils.processListItem(this.skillList);       //处理技能
        BattleUtils.processMapItem(this.effectMap);        //处理buf

        //恢复
        if (!this.bIsDead) {
            const healHp = this.hpRegen.getV();
            if (healHp.greaterThanOrEqualTo(MyDecimal.ONE) && this.hp.lessThan(this.hpMax.getV())) {
                const d = this.hpRecoverTimeCD.getV().floor().toNumber();
                if (this.hpRecoverTime >= d) {
                    this.hpRecoverTime -= d;
                    this.healHp(healHp, null);
                }
            }

            const manaRegen = this.manaRegen.getV();
            if (manaRegen.greaterThanOrEqualTo(MyDecimal.ONE) && this.mana.lessThan(this.manaMax.getV())) {
                const d = this.manaRecoverTimeCD.getV().floor().toNumber();
                if (this.manaRecoverTime >= d) {
                    this.manaRecoverTime -= d;
                    this.setMana(manaRegen, null);
                }
            }
        }

        //统计数量
        if (this.actorType !== E_ActorType.Pet) {
            if (this.camp === E_Camp.Left) {
                Battle.INS.leftActorCount++;
            }
            else {
                Battle.INS.rightActorCount++;
            }
        }

        //释放死亡角色
        if (this.bCanRemove) {
            BattleRecord.actorDestroy(this);
            this.destroy();
        }
    }


    /**
     * 最后更新
     */
    public lateUpdate(): void {

        //释放
        BattleUtils.clearListDestroyedItem(this.shieldList);
        BattleUtils.clearListDestroyedItem(this.skillList);
        BattleUtils.clearMapDestroyedItem(this.effectMap);

        //执行
        BattleUtils.lateUpdateListItem(this.skillList);
        BattleUtils.lateUpdateMapItem(this.effectMap);
    }
}