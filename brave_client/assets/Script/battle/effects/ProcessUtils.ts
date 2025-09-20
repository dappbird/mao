
import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { BattleActor } from "../BattleActor";
import { BattleRecord } from "../BattleRecord";
import { BattleSkill } from "../BattleSkill";
import { BattleSkillEffect } from "../BattleSkillEffect";
import { BattleUtils } from "../BattleUtils";


/**概率基准值 */
const RATIO_BASE = new Decimal(10000);

/**
 * 计算工具
 */
export abstract class ProcessUtils {

    /**系数值 */
    public static skillRatio = MyDecimal.ZERO;
    /**固定值 */
    public static skillFixed = MyDecimal.ZERO;


    /**
     * 是否触发
     * @param skill 
     * @param recver 
     * @param effectConfig 
     * @returns 
     */
    public static isTrigger(
        skill: BattleSkill,
        recver: BattleActor,
        effectConfig: CDSkillEffect
    ): boolean {

        const skillLevel = skill.level;
        const ratio = new Decimal(effectConfig.rate + (skillLevel - 1) * effectConfig.rateGrow).div(RATIO_BASE);
        let trigger = ratio.greaterThanOrEqualTo(MyDecimal.ONE);

        if (!trigger) {
            const r = BattleUtils.random();
            trigger = r.lessThan(ratio);
        }

        if (!trigger) {
            BattleRecord.skillEffectUnTrigger(skill, recver, effectConfig);
        }

        return trigger;
    }


    /**
     * 获取技能系数和固定值
     * @param skill 
     * @param effectConfig 
     * @param effect 
     */
    public static getSkillRatioFixed(
        skill: BattleSkill,
        effectConfig: CDSkillEffect,
        effect?: BattleSkillEffect
    ): void {

        const skillLevel = skill.level;
        const stack = effect ? effect.stack : 1;
        const r = (effectConfig.para_1 + effectConfig.paraGrow_1 * (skillLevel - 1) * stack);
        const f = effectConfig.para_2 + effectConfig.paraGrow_2 * (skillLevel - 1) * stack;

        this.skillRatio = new Decimal(r).div(RATIO_BASE);
        this.skillFixed = new Decimal(f);
    }
}