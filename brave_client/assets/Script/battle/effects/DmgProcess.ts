
import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { MathUtils } from "../../api/math/MathUtils";
import { E_ActorType } from "../../data/defs/server_fight/E_ActorType";
import { E_BattleConfig } from "../../data/defs/server_fight/E_BattleConfig";
import { E_Camp } from "../../data/defs/server_fight/E_Camp";
import { E_SkillEffect, E_SkillElement } from "../../data/defs/server_fight/E_SkillEffect";
import { E_SkillTrigger } from "../../data/defs/server_fight/E_SkillTrigger";
import { E_SkillType } from "../../data/defs/server_fight/E_SkillType";
import { E_SkillGlobal } from "../../data/defs/skill/E_SkillGlobal";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { CDSkillGlobal } from "../../data/excel/CDSkillGlobal";
import { BattleFightParam } from "../../data/struct/BattleFightParam";
import { Battle } from "../Battle";
import { BattleActor } from "../BattleActor";
import { BattleRecord } from "../BattleRecord";
import { BattleSkill } from "../BattleSkill";
import { BattleUtils } from "../BattleUtils";
import { ProcessUtils } from "./ProcessUtils";


/**概率基准值 */
const RATIO_BASE = new Decimal(10000);



/**
 * 伤害计算
 */
export abstract class DmgProcess {

    /**初始化过 */
    private static inited = false;

    //命中
    private static hitBase = MyDecimal.ZERO;
    private static hitMinv = MyDecimal.ZERO;

    //格挡
    private static unblockBase = MyDecimal.ZERO;
    private static unblockMinv = MyDecimal.ZERO;
    private static blockRatio = MyDecimal.ZERO;

    //暴击
    private static critBase = MyDecimal.ZERO;
    private static critMinv = MyDecimal.ZERO;
    private static critDmgBase = MyDecimal.ZERO;

    //连击
    private static dribbleBase = MyDecimal.ZERO;
    private static dribbleMinv = MyDecimal.ZERO;

    //波动
    private static waveBase = MyDecimal.ZERO;
    private static waveRange = MyDecimal.ZERO;

    /**
     * 初始化
     */
    public static init(): void {
        if (this.inited) {
            return;
        }

        this.hitBase = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.HitBase).Value).div(RATIO_BASE);
        this.hitMinv = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.HitMin).Value).div(RATIO_BASE);

        this.unblockBase = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.UnBlockBase).Value).div(RATIO_BASE);
        this.unblockMinv = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.UnBlockMin).Value).div(RATIO_BASE);
        this.blockRatio = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.BlockRatio).Value).div(RATIO_BASE);

        this.critBase = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.CritBase).Value).div(RATIO_BASE);
        this.critDmgBase = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.CritDmgBase).Value).div(RATIO_BASE);

        this.dribbleBase = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.DribbleBase).Value).div(RATIO_BASE);

        this.waveRange = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.WaveRange).Value).div(RATIO_BASE).mul(2);
        this.waveBase = this.waveRange.div(2).neg().add(MyDecimal.ONE); //1 - this.waveRange / 2;

        //标记
        this.inited = true;
    }


    /**
     * 是否为直接伤害类型
     * @param effectType 
     * @returns 
     */
    public static isMyType(
        effectType: E_SkillEffect
    ): boolean {

        if (effectType >= E_SkillEffect.SE_10 && effectType <= E_SkillEffect.SE_20) {
            return true;
        }
        if (effectType >= E_SkillEffect.SE_30 && effectType <= E_SkillEffect.SE_31) {
            return true;
        }
        return false;
    }


    /**
     * 处理
     * @param sender 
     * @param recver 
     * @param skill 
     * @param effectConfig 
     * @param effectType 
     */
    public static process(
        sender: BattleActor,
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect,
        effectType = effectConfig.effectType
    ): void {

        if (!skill.config) {
            return;
        }
        if (!recver || recver.destroyed || recver.bIsDead) {
            return; //角色挂了
        }
        if (!ProcessUtils.isTrigger(skill, recver, effectConfig)) {
            return;
        }

        //技能伤害系数与固定值
        ProcessUtils.getSkillRatioFixed(skill, effectConfig);
        const skillRatio = ProcessUtils.skillRatio;
        const skillFixed = ProcessUtils.skillFixed;

        //连击 (目前只有普通攻击会连击)
        if (effectConfig.last <= 0
            && skill.config.type === E_SkillType.Normal) {
            let canDribble = true;
            const sameSkill = sender.dribbleSkillID === skill.skillId;
            if (sameSkill) {
                if (sender.dribbleCount >= E_BattleConfig.MaxDribbleCount) {
                    canDribble = false;
                }
            }

            if (canDribble) {
                const t1 = sender.dribble.getV().sub(recver.res.getV());
                const t2 = t1.abs().add(RATIO_BASE);
                const ratio = MathUtils.clampDecial(t1.div(t2).add(this.dribbleBase), this.dribbleMinv, MyDecimal.ONE);
                const trigger = ratio.greaterThanOrEqualTo(MyDecimal.ONE) || ratio.greaterThan(BattleUtils.random()); // 1 <= ratio || BattleUtils.random() < ratio;
                if (trigger) {
                    BattleRecord.dribble(recver, skill, effectConfig, effectType);

                    //处理连击
                    sender.dribbleNotDone = true;
                    if (!sameSkill) {
                        sender.dribbleCount = 0;
                        sender.dribbleSkillID = skill.skillId;
                    }

                    //连击恢复
                    const dribbleRegen = sender.dribbleRegen.getV().floor();
                    if (!dribbleRegen.eq(MyDecimal.ZERO)) { // !== 0
                        sender.healHp(dribbleRegen, null);
                    }

                    //触发
                    sender.trigger.process(E_SkillTrigger.ST_320);
                }
                else {
                    canDribble = false;
                }
            }

            if (!canDribble) {
                sender.clearDribble();
            }
        }

        //命中 + 闪避
        if (skill.config.type !== E_SkillType.Active) {
            const t1 = sender.hit.getV().sub(recver.dodge.getV());
            const t2 = t1.abs().add(RATIO_BASE);
            const ratio = MathUtils.clampDecial(t1.div(t2).add(this.hitBase), this.hitMinv, MyDecimal.ONE); //MathUtils.clamp(this.hitBase + t1 / t2, this.hitMinv, 1);
            const trigger = ratio.greaterThanOrEqualTo(MyDecimal.ONE) || ratio.greaterThan(BattleUtils.random());// 1 <= ratio || BattleUtils.random() < ratio;
            if (!trigger) {
                BattleRecord.dodge(recver, skill, effectConfig);
                //闪避恢复
                const dodgeRegen = recver.dodgeRegen.getV().floor();
                if (!dodgeRegen.eq(MyDecimal.ZERO)) {
                    recver.healHp(dodgeRegen, null);
                }
                //被闪避了
                recver.trigger.process(E_SkillTrigger.ST_300);
                if (skill.config.type === E_SkillType.Normal) {
                    sender.trigger.process(E_SkillTrigger.ST_301);
                }
                return;
            }
        }

        //格挡判断
        let block = MyDecimal.ZERO;
        {
            const t1 = sender.hit.getV().sub(recver.block.getV());
            const t2 = t1.abs().add(RATIO_BASE);
            const ratio = MathUtils.clampDecial(t1.div(t2).add(this.unblockBase), this.unblockMinv, MyDecimal.ONE); //MathUtils.clamp(this.unblockBase + t1 / t2, this.unblockMinv, 1);
            const trigger = ratio.greaterThanOrEqualTo(MyDecimal.ONE) || ratio.greaterThan(BattleUtils.random()); //1 <= ratio || BattleUtils.random() < ratio;
            if (!trigger) {
                //格挡
                block = this.blockRatio;
                BattleRecord.block(recver, skill, effectConfig, block.toNumber());

                //格挡恢复
                const blockRegen = recver.blockRegen.getV().floor();
                if (!blockRegen.eq(MyDecimal.ZERO)) {
                    recver.healHp(blockRegen, null);
                }

                //触发
                recver.trigger.process(E_SkillTrigger.ST_330);
                sender.trigger.process(E_SkillTrigger.ST_331);
            }
        }

        //暴击
        let critDmgRatio = MyDecimal.ONE;
        let isCrit = false;
        if (effectConfig.last === 0) { //持续伤害的不会暴击
            const t1 = sender.crit.getV().sub(recver.res.getV());
            const t2 = t1.abs().add(RATIO_BASE);
            const ratio = MathUtils.clampDecial(t1.div(t2).add(this.critBase), this.critMinv, MyDecimal.ONE); //MathUtils.clamp(this.critBase + t1 / t2, this.critMinv, 1);
            const trigger = ratio.greaterThanOrEqualTo(MyDecimal.ONE) || ratio.greaterThan(BattleUtils.random()); //1 <= ratio || BattleUtils.random() < ratio;
            if (trigger) {
                //计算暴击率
                critDmgRatio = this.critDmgBase.add(sender.critDmg.getV().div(RATIO_BASE));
                BattleRecord.crit(recver, skill, effectConfig, critDmgRatio.toNumber());
                isCrit = true;
                //暴击恢复
                const critRegen = sender.critRegen.getV().floor();
                if (!critRegen.eq(MyDecimal.ZERO)) {
                    sender.healHp(critRegen, null);
                }
                //普攻 + 非持续性伤害
                if (skill.config.type === E_SkillType.Normal && effectConfig.last <= 0) {
                    sender.trigger.process(E_SkillTrigger.ST_310);
                    recver.trigger.process(E_SkillTrigger.ST_311);
                }
            }
        }

        //免伤 + 额外伤害
        let ratio = MyDecimal.ONE;
        let fixed = MyDecimal.ZERO;
        {
            ratio = ratio.add(recver.immuneInjuryRatio.getV().div(RATIO_BASE));
            fixed = fixed.add(recver.immuneInjuryFixed.getV());
            //额外免伤值
            if (skill.config.type === E_SkillType.Active) {
                ratio = ratio.add(sender.extraInjuryRatio.getV().sub(recver.extraReductionRatio.getV()));
                fixed = fixed.add(sender.extraInjuryFixed.getV().sub(recver.extraReductionFixed.getV()));
            }
        }

        //计算伤害
        let dmg = MyDecimal.ZERO;
        if (!skillRatio.eq(MyDecimal.ZERO) || !skillFixed.eq(MyDecimal.ZERO)) { //if (skillRatio !== 0 || skillFixed !== 0) {
            dmg = this.getDmgByEffectType(sender, recver, effectType, skillRatio, skillFixed);
        }
        dmg = dmg.mul(MyDecimal.ONE.sub(block)).mul(ratio).add(fixed);    //dmg = dmg * (1 - block) * ratio + fixed;

        //波动值
        const wave = this.waveBase.add(BattleUtils.random().mul(this.waveRange));  //this.waveBase + BattleUtils.random() * this.waveRange;
        //最终伤害 = max[计算伤害, 保底伤害(去除了)] * 波动值 * 暴击系数
        let finalv = dmg.mul(wave).mul(critDmgRatio).floor();   //Math.floor(dmg * wave * critDmgRatio);

        //TODO 看战斗
        // const hpMax = recver.hp);
        // finalv = MathUtils.clamp(Math.floor(hpMax / 20), 1, hpMax);

        //护盾
        const shieldList = recver.shieldList;
        if (shieldList && finalv.greaterThan(MyDecimal.ZERO)) {
            for (let i = 0, len = shieldList.length; i < len; i++) {
                if (shieldList[i].canRecvDmg()) {
                    finalv = finalv.sub(shieldList[i].recvDmg(finalv));
                    if (finalv.lessThanOrEqualTo(MyDecimal.ZERO)) {
                        break;
                    }
                }
            }
        }

        //即死
        if (MyDecimal.ONE.eq(sender.enemyHaveToDead.getV())
            && recver.actorType === E_ActorType.Monster) {
            BattleRecord.haveToDie(recver, skill, effectConfig);
            if (finalv.lessThan(recver.hp)) {
                finalv = recver.hp;
            }
        }

        //进入伤害实施
        const param = BattleFightParam.create();
        param.isCrit = isCrit;
        recver.hurtHp(finalv, skill, false, param);
        param.destroy();

        //触发被动
        if (finalv.greaterThan(MyDecimal.ZERO) && skill.config.type === E_SkillType.Normal) {
            sender.trigger.process(E_SkillTrigger.ST_210);
        }
    }


    /**
     * 获取指定技能类型的伤害
     * @param send 
     * @param recv 
     * @param effectType 
     * @param ratio 
     * @param fixed 
     */
    private static getDmgByEffectType(
        send: BattleActor,
        recv: BattleActor,
        effectType: E_SkillEffect,
        ratio: Decimal,
        fixed: Decimal
    ): Decimal {

        let dmgv = MyDecimal.ZERO;

        switch (effectType) {
            case E_SkillEffect.SE_10:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Phy, ratio, fixed));
                break;
            case E_SkillEffect.SE_11:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Fire, ratio, fixed));
                break;
            case E_SkillEffect.SE_12:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Ice, ratio, fixed));
                break;
            case E_SkillEffect.SE_13:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Light, ratio, fixed));
                break;
            case E_SkillEffect.SE_14:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Phy, ratio, fixed));
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Fire, ratio, fixed));
                break;
            case E_SkillEffect.SE_15:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Phy, ratio, fixed));
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Ice, ratio, fixed));
                break;
            case E_SkillEffect.SE_16:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Phy, ratio, fixed));
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Light, ratio, fixed));
                break;
            case E_SkillEffect.SE_17:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Fire, ratio, fixed));
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Ice, ratio, fixed));
                break;
            case E_SkillEffect.SE_18:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Fire, ratio, fixed));
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Light, ratio, fixed));
                break;
            case E_SkillEffect.SE_19:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Ice, ratio, fixed));
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.Light, ratio, fixed));
                break;
            case E_SkillEffect.SE_20:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.All, ratio, fixed));
                break;
            case E_SkillEffect.SE_30:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.HpMax, ratio, fixed));
                break;
            case E_SkillEffect.SE_31:
                dmgv = dmgv.add(this.getDmgByType(send, recv, E_SkillElement.EnemyHpMax, ratio, fixed));
                break;

            default:
                console.error('未知的伤害类型：' + effectType);
                break;
        }

        return dmgv;
    }


    /**
     * 获取指定元素类型的伤害
     * @param sender 
     * @param recver 
     * @param eleType 
     * @param ratio 
     * @param fixed 
     * @param fromAll 
     * @returns 
     */
    public static getDmgByType(
        sender: BattleActor,
        recver: BattleActor,
        eleType: E_SkillElement,
        ratio: Decimal,
        fixed: Decimal,
        fromAll = false
    ): Decimal {

        let dmgv = MyDecimal.ZERO;

        //宠物属性由角色计算， by 许策划 at 2022.07.21
        if (sender.actorType === E_ActorType.Pet) {
            const left = sender.camp === E_Camp.Left;
            const role = left ? Battle.INS.getLeftRole() : Battle.INS.getRightRole();
            if (role && !role.destroyed) {
                sender = role;
            }
            else {
                return MyDecimal.ZERO;
            }
        }

        switch (eleType) {
            case E_SkillElement.Phy:
                {
                    let atk = sender.phyAtk.getV();
                    const def = MyDecimal.ONE.div(recver.phyDef.getV().div(RATIO_BASE).add(MyDecimal.ONE));// 1 / (1 + recver.phyDef) / 10000);
                    //TODO 普通攻击不应该为0
                    if (atk.lessThanOrEqualTo(MyDecimal.ZERO) && !fromAll) {
                        console.error('普通攻击为0，先改成30-50');
                        atk = BattleUtils.random().mul(20).add(30); // MathUtils.random(30, 50);
                    }
                    dmgv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Fire:
                {
                    const atk = sender.fireAtk.getV();
                    const def = MyDecimal.ONE.div(recver.fireDef.getV().div(RATIO_BASE).add(MyDecimal.ONE));
                    dmgv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Ice:
                {
                    const atk = sender.iceAtk.getV();
                    const def = MyDecimal.ONE.div(recver.iceDef.getV().div(RATIO_BASE).add(MyDecimal.ONE));
                    dmgv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Light:
                {
                    const atk = sender.lightAtk.getV();
                    const def = MyDecimal.ONE.div(recver.lightDef.getV().div(RATIO_BASE).add(MyDecimal.ONE));
                    dmgv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.HpMax:
                {
                    const atk = sender.hpMax.getV();
                    dmgv = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.EnemyHpMax:
                {
                    const atk = recver.hpMax.getV();
                    dmgv = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.All:
                {
                    for (let i = 0, len = E_SkillElement.Light; i <= len; i++) {
                        const v = this.getDmgByType(sender, recver, i, ratio, fixed, true);
                        dmgv = dmgv.add(v);
                    }
                }
                break;

            default:
                console.error("未知的伤害属性类型：" + eleType);
                break;
        }

        return dmgv.floor();    //取整
    }
}