
import Decimal from "decimal.js";
import { E_SkillEffect } from "../../data/defs/server_fight/E_SkillEffect";
import { BattleSkillEffect } from "../BattleSkillEffect";
import { DmgProcess } from "./DmgProcess";
import { SE_LoopAction } from "./SE_LoopAction";


/**
 * 持续性伤害
 */
export class SE_LoopDmg extends SE_LoopAction {

    /**更改的类型 */
    protected effectType: E_SkillEffect;


    public loopAction(): void {
        DmgProcess.process(
            this.effect.sender,
            this.effect.recver,
            this.effect.skill,
            this.effect.config,
            this.effectType
        );
    }


    /**
     * 处理
     * @param effect 
     * @param effectType 
     * @param loopTime 
     */
    public static create(
        effect: BattleSkillEffect,
        effectType: E_SkillEffect,
        loopTime: Decimal
    ): void {

        const se = new SE_LoopDmg().setLoopTime(loopTime);

        se.effect = effect;
        se.effectType = effectType;
        effect.addComponent(se);
    }
}