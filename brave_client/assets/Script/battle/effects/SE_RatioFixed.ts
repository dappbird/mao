import { E_ActorDp, E_MathDepth } from "../../data/defs/server_fight/E_ActorDp";
import { BattleSkillEffect } from "../BattleSkillEffect";
import { ProcessUtils } from "./ProcessUtils";



/**
 * 属性变更，分开统计百分比和固定值
 */
export abstract class SE_RatioFixed {

    /**
     * 处理
     * @param effect 
     * @param ratio 
     * @param fixed 
     * @param negative 
     */
    public static process(
        effect: BattleSkillEffect,
        ratio: E_ActorDp,
        fixed: E_ActorDp,
        negative = false
    ): void {

        const depth = E_MathDepth.Buf;

        effect.addSender(ratio, () => {
            const v = ProcessUtils.skillRatio;
            return negative ? v.neg() : v;
        }, depth);

        effect.addSender(fixed, () => {
            const v = ProcessUtils.skillFixed;
            return negative ? v.neg() : v;
        }, depth);
    }
}