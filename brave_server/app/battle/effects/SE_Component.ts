import { DestroyedObj } from "../../api/struct/DestroyedObj";
import { BattleSkillEffect } from "../BattleSkillEffect";



/**
 * 效果组件
 */
export abstract class SE_Component extends DestroyedObj {
    
    /**buf */
    public effect: BattleSkillEffect;

    /**更新 */
    public update(dt: number): void {
    }

    /**处理 */
    public process(): void {
    }
}