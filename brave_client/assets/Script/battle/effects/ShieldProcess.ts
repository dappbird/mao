import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { E_SkillEffect, E_SkillElement } from "../../data/defs/server_fight/E_SkillEffect";
import { E_SkillGlobal } from "../../data/defs/skill/E_SkillGlobal";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { CDSkillGlobal } from "../../data/excel/CDSkillGlobal";
import { BattleActor } from "../BattleActor";
import { BattleSkill } from "../BattleSkill";
import { BattleUtils } from "../BattleUtils";
import { ProcessUtils } from "./ProcessUtils";



/**
 * 护盾计算
 */
export abstract class ShieldProcess {

    /**初始化过 */
    private static inited = false;
    /**波动基准 */
    private static waveBase = MyDecimal.ZERO;
    /**波动范围 */
    private static waveRange = MyDecimal.ZERO;


    /**
    * 初始化
    */
    public static init(): void {
        if (this.inited) {
            return;
        }

        this.waveRange = new Decimal(CDSkillGlobal.getData(E_SkillGlobal.WaveRange).Value).div(10000).mul(2);
        this.waveBase = this.waveRange.div(2).neg().add(MyDecimal.ONE);

        //标记
        this.inited = true;
    }


    /**
    * 是否为我的类型
    * @param effectType 
    * @returns 
    */
    public static isMyType(
        effectType: E_SkillEffect
    ): boolean {

        if (effectType >= E_SkillEffect.SE_71
            && effectType <= E_SkillEffect.SE_76) {
            return true;
        }

        return false;
    }


    /**
     * 获取护盾值
     * @param sender 
     * @param recver 
     * @param skill 
     * @param effectConfig 
     * @returns 
     */
    public static getShieldValue(
        sender: BattleActor,
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect
    ): Decimal {

        if (!ProcessUtils.isTrigger(skill, recver, effectConfig)) {
            return MyDecimal.ZERO;
        }

        //技能伤害系数与固定值
        ProcessUtils.getSkillRatioFixed(skill, effectConfig);
        const skillRatio = ProcessUtils.skillRatio;
        const skillFixed = ProcessUtils.skillFixed;

        //护盾值
        const v = this.getShieldByEffectType(sender, recver, effectConfig.effectType, skillRatio, skillFixed);
        const wave = this.waveBase.add(BattleUtils.random().mul(this.waveRange));

        //最终值
        const shieldv = v.mul(wave);

        return shieldv;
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
    private static getShieldByEffectType(
        send: BattleActor,
        recv: BattleActor,
        effectType: E_SkillEffect,
        ratio: Decimal,
        fixed: Decimal
    ): Decimal {

        let shieldv = MyDecimal.ZERO;

        switch (effectType) {
            case E_SkillEffect.SE_71:
                shieldv = this.getShieldByType(send, recv, E_SkillElement.Phy, ratio, fixed);
                break;
            case E_SkillEffect.SE_72:
                shieldv = this.getShieldByType(send, recv, E_SkillElement.Fire, ratio, fixed);
                break;
            case E_SkillEffect.SE_73:
                shieldv = this.getShieldByType(send, recv, E_SkillElement.Ice, ratio, fixed);
                break;
            case E_SkillEffect.SE_74:
                shieldv = this.getShieldByType(send, recv, E_SkillElement.Light, ratio, fixed);
                break;
            case E_SkillEffect.SE_75:
                shieldv = this.getShieldByType(send, recv, E_SkillElement.All, ratio, fixed);
                break;
            case E_SkillEffect.SE_76:
                shieldv = this.getShieldByType(send, recv, E_SkillElement.HpMax, ratio, fixed);
                break;

            default:
                console.error('未知的治疗类型：' + effectType);
                break;
        }

        return shieldv;
    }


    /**
     * 获取指定元素类型的护盾
     * @param send 
     * @param recv 
     * @param eleType 
     * @param ratio 
     * @param fixed 
     * @returns 
     */
    public static getShieldByType(
        send: BattleActor,
        recv: BattleActor,
        eleType: E_SkillElement,
        ratio: Decimal,
        fixed: Decimal
    ): Decimal {

        let shieldv = MyDecimal.ZERO;

        switch (eleType) {
            case E_SkillElement.Phy:
                {
                    const atk = send.phyAtk.getV();
                    const def = MyDecimal.ONE.div(recv.phyDef.getV().div(10000).add(MyDecimal.ONE));
                    shieldv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Fire:
                {
                    const atk = send.fireAtk.getV();
                    const def = MyDecimal.ONE.div(recv.fireDef.getV().div(10000).add(MyDecimal.ONE));
                    shieldv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Ice:
                {
                    const atk = send.iceAtk.getV();
                    const def = MyDecimal.ONE.div(recv.iceDef.getV().div(10000).add(MyDecimal.ONE));
                    shieldv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.Light:
                {
                    const atk = send.lightAtk.getV();
                    const def = MyDecimal.ONE.div(recv.lightDef.getV().div(10000).add(MyDecimal.ONE));
                    shieldv = atk.mul(def).mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.HpMax:
                {
                    const atk = send.hpMax.getV();
                    shieldv = atk.mul(ratio).add(fixed);
                }
                break;

            case E_SkillElement.All:
                {
                    for (let i = E_SkillElement.All - 1; i >= 0; i--) {
                        if (i === E_SkillElement.EnemyHpMax || i === E_SkillElement.HpMax) {
                            continue;
                        }
                        const v = this.getShieldByType(send, recv, i, ratio, fixed);
                        shieldv = shieldv.add(v);
                    }
                }
                break;

            default:
                console.error("未知的护盾属性类型：" + eleType);
                break;
        }

        return shieldv.floor(); //取整
    }
}