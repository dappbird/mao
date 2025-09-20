
import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { E_SkillEffect, E_SkillElement } from "../../data/defs/server_fight/E_SkillEffect";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { BattleActor } from "../BattleActor";
import { BattleSkill } from "../BattleSkill";
import { ProcessUtils } from "./ProcessUtils";


/**概率基准值 */
const RATIO_BASE = new Decimal(10000);



/**
 * 治疗计算
 */
export abstract class HealProcess {


    /**
    * 是否为受理类型
    * @param effectType 
    * @returns 
    */
    public static isMyType(effectType: E_SkillEffect): boolean {
        if (effectType >= E_SkillEffect.SE_51 && effectType <= E_SkillEffect.SE_55) {
            return true;
        }
        if (effectType === E_SkillEffect.SE_61) {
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
     * @returns 
     */
    public static process(
        sender: BattleActor,
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect,
        effectType = effectConfig.effectType
    ): void {

        if (!this.isMyType(effectType)) {
            console.error('非治疗类型：' + effectType);
            return;
        }
        if (!recver || recver.destroyed || recver.bIsDead) {
            return;  //角色挂了
        }
        if (!ProcessUtils.isTrigger(skill, recver, effectConfig)) {
            return;
        }

        //技能伤害系数与固定值
        ProcessUtils.getSkillRatioFixed(skill, effectConfig);
        const skillRatio = ProcessUtils.skillRatio;
        const skillFixed = ProcessUtils.skillFixed;

        //恢复的数值
        const heal = this.getHealByEffectType(sender, recver, effectType, skillRatio, skillFixed);

        //承疗效果
        const healRatio = recver.healRatio.getV();
        const healFixed = recver.healFixed.getV();
        const finalHeal = heal.add(heal.mul(healRatio).div(RATIO_BASE).floor()).add(healFixed);  // heal + Math.floor(heal * healRatio / RATIO_BASE) + healFixed;

        //实施治疗
        recver.healHp(finalHeal, skill);
    }


    /**
     * 获取指定技能类型的恢复
     * @param send 
     * @param recv 
     * @param effectType 
     * @param ratio 
     * @param fixed 
     * @returns 
     */
    private static getHealByEffectType(
        send: BattleActor,
        recv: BattleActor,
        effectType: E_SkillEffect,
        ratio: Decimal,
        fixed: Decimal
    ): Decimal {

        let healv = MyDecimal.ZERO;
        switch (effectType) {
            case E_SkillEffect.SE_51:
                healv = healv.add(this.getHealByType(send, recv, E_SkillElement.Phy, ratio, fixed));
                break;
            case E_SkillEffect.SE_52:
                healv = healv.add(this.getHealByType(send, recv, E_SkillElement.Fire, ratio, fixed));
                break;
            case E_SkillEffect.SE_53:
                healv = healv.add(this.getHealByType(send, recv, E_SkillElement.Ice, ratio, fixed));
                break;
            case E_SkillEffect.SE_54:
                healv = healv.add(this.getHealByType(send, recv, E_SkillElement.Light, ratio, fixed));
                break;
            case E_SkillEffect.SE_55:
                healv = healv.add(this.getHealByType(send, recv, E_SkillElement.All, ratio, fixed));
                break;
            case E_SkillEffect.SE_61:
                healv = healv.add(this.getHealByType(send, recv, E_SkillElement.HpMax, ratio, fixed));
                break;

            default:
                console.error('未知的治疗类型：' + effectType);
                break;
        }

        return healv;
    }


    /**
    * 获取指定元素类型的治疗
    * @param send 
    * @param recv 
    * @param eleType 
    * @param ratio 
    * @param fixed 
    * @returns 
    */
    public static getHealByType(
        send: BattleActor,
        recv: BattleActor,
        eleType: E_SkillElement,
        ratio: Decimal,
        fixed: Decimal
    ): Decimal {

        let v = MyDecimal.ZERO;

        switch (eleType) {
            case E_SkillElement.Phy:
                {
                    const atk = send.phyAtk.getV();
                    v = atk.mul(ratio).add(fixed); //atk * ratio + fixed;
                }
                break;

            case E_SkillElement.Fire:
                {
                    const atk = send.fireAtk.getV();
                    v = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Ice:
                {
                    const atk = send.iceAtk.getV();
                    v = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Light:
                {
                    const atk = send.lightAtk.getV();
                    v = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.HpMax:
                {
                    const atk = send.hpMax.getV();
                    v = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.All:
                {
                    for (let i = E_SkillElement.All - 1; i >= 0; i--) {
                        if (i === E_SkillElement.EnemyHpMax || i === E_SkillElement.HpMax) {
                            continue;
                        }
                        v = v.add(this.getHealByType(send, recv, i, ratio, fixed));
                    }
                }
                break;

            default:
                console.error("未知的恢复属性类型：" + eleType);
                break;
        }

        //取整
        return v.floor();
    }
}