
import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { E_ActorDp, E_MathDepth } from "../../data/defs/server_fight/E_ActorDp";
import { BattleSkillEffect } from "../BattleSkillEffect";
import { ProcessUtils } from "./ProcessUtils";


/**
 * 属性变更
 */
export abstract class SE_AttrAdd {


    /**
     * 处理
     * @param effect 
     * @param dpType 
     * @param negative 
     */
    public static processBool(
        effect: BattleSkillEffect,
        dpType: E_ActorDp,
        negative = false
    ): void {
        effect.addSender(dpType, () => {
            return negative ? MyDecimal.ZERO : MyDecimal.ONE;
        }, E_MathDepth.Buf);
    }


    /**
     * 处理
     * @param effect 
     * @param dpType 
     * @param negative 
     */
    public static process(
        effect: BattleSkillEffect,
        dpType: E_ActorDp,
        negative = false
    ): void {

        const depth = E_MathDepth.Buf;

        effect.addSender(dpType, () => {
            const dp = effect.recver.getDp(dpType);
            if (!dp) {
                return MyDecimal.ZERO;
            }

            const fixed = ProcessUtils.skillFixed;
            const ratio = ProcessUtils.skillRatio;
            const basev = dp.getV(depth - 1);
            const v = fixed.add(ratio.mul(basev)).floor();      //   Math.floor(fixed + ratio * basev);
            return negative ? v.neg() : v;
        }, depth);
    }
}