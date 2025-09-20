import Decimal from "decimal.js";
import { DestroyedObj } from "../api/struct/DestroyedObj";
import { HashMap } from "../api/struct/HashMap";
import { E_BattleConfig } from "../data/defs/server_fight/E_BattleConfig";
import { E_SkillTrigger } from "../data/defs/server_fight/E_SkillTrigger";
import { E_SkillType } from "../data/defs/server_fight/E_SkillType";
import { BattleRecord } from "./BattleRecord";
import { BattleSkill } from "./BattleSkill";
import { BattleSkillEffect } from "./BattleSkillEffect";



/**
 * 触发器
 */
export class BattleTrigger extends DestroyedObj {

    /**触发技能表 */
    protected skillMap = new HashMap<E_SkillTrigger, BattleSkill[]>();
    /**触发buf表 */
    protected effectMap = new HashMap<E_SkillTrigger, BattleSkillEffect[]>();


    /**释放 */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        this.skillMap.destroy();
        this.effectMap.destroy();

        return super.destroy();
    }


    /**
     * 添加技能触发
     * @param skill 
     */
    public addSkillTrigger(skill: BattleSkill): void {
        if (!skill
            || skill.destroyed) {
            return;
        }

        if (skill.config.type !== E_SkillType.Passive) {
            return;
        }

        let list = this.skillMap.get(skill.config.triggerType);
        if (!list) {
            list = [];
            this.skillMap.put(skill.config.triggerType, list);
        }

        if (-1 === list.indexOf(skill)) {
            list.push(skill);
        }
        else {
            console.error('多次添加技能：' + skill.config.id);
        }
    }


    /**
     * 移除技能触发
     * @param skill 
     */
    public removeSkillTrigger(skill: BattleSkill): void {
        if (!skill
            || skill.destroyed) {
            return;
        }

        if (skill.config.type !== E_SkillType.Passive) {
            return;
        }

        const list = this.skillMap.get(skill.config.triggerType);
        if (list) {
            const idx = list.indexOf(skill);
            if (idx >= 0) {
                list.splice(idx, 1);
                return;
            }
        }

        // console.error('试图移除不存在的技能触发：' + skill.config.id);
    }


    /**
     * 添加buf触发
     * @param effect 
     * @returns 
     */
    public addEffectTrigger(effect: BattleSkillEffect): void {
        if (!effect
            || effect.destroyed) {
            return;
        }

        const config = effect.skill.config;

        if (!BattleTrigger.isSkillEffectTrigger(config.triggerType)) {
            console.error("添加未知的 buf 状态 trigger 类型：" + config.triggerType);
            return;
        }

        let list = this.effectMap.get(config.triggerType);
        if (!list) {
            list = [];
            this.effectMap.put(config.triggerType, list);
        }

        if (-1 === list.indexOf(effect)) {
            list.push(effect);
        }
        else {
            console.error('多次添加buf：' + config.id);
        }
    }


    /**
     * 移除buf触发
     * @param effect 
     */
    public removeEffectTrigger(effect: BattleSkillEffect): void {
        if (!effect
            || effect.destroyed) {
            return;
        }
        const config = effect.skill.config;
        const list = this.effectMap.get(config.triggerType);

        if (list) {
            const idx = list.indexOf(effect);
            if (idx >= 0) {
                list.splice(idx, 1);
                return;
            }
        }

        // console.error('试图移除不存在的buf触发：' + config.id);
    }


    /**
     * 触发
     * @param triggerType 
     */
    public process(
        triggerType: E_SkillTrigger,
        args?: any
    ): void {

        if (this.destroyed) {
            return;
        }

        const isEffect = BattleTrigger.isSkillEffectTrigger(triggerType);

        if (isEffect) {
            const list = this.effectMap.get(triggerType);
            if (!list || list.length === 0) {
                return;
            }

            for (let i = 0, len = list.length; i < len; i++) {
                const effect = list[i];
                if (effect && !effect.destroyed) {
                    const trigger = this.checkTrigger(effect.skill, args);
                    BattleRecord.trigger(effect.skill, trigger, false);
                    effect.updateActive(trigger);
                }
            }
        }
        else {
            const list = this.skillMap.get(triggerType);
            if (!list || list.length === 0) {
                return;
            }

            for (let i = 0, len = list.length; i < len; i++) {
                const skill = list[i];
                if (!skill || !skill.canRelease()) {
                    continue;
                }

                const trigger = this.checkTrigger(skill, args);
                if (trigger) {
                    BattleRecord.trigger(skill, false, true);
                    skill.release();
                }
            }
        }
    }


    /**
     * 判断是否触发
     * @param skill 
     * @param args 
     * @returns 
     */
    private checkTrigger(
        skill: BattleSkill,
        args?: any
    ): boolean {

        const actor = skill.actor;
        const config = skill.config;

        switch (config.triggerType) {
            case E_SkillTrigger.ST_100:
                return true;

            case E_SkillTrigger.ST_110:
                {
                    const curv = actor.hp;
                    const maxhp = actor.hpMax.getV();
                    const ratio = new Decimal(config.triggerParam).div(E_BattleConfig.ProbabilityBase);
                    const cmpv = maxhp.mul(ratio).floor();  //Math.floor(maxhp * ratio);
                    if (curv.greaterThanOrEqualTo(cmpv)) {
                        return true;
                    }
                }
                break;

            case E_SkillTrigger.ST_111:
                {
                    const curv = actor.hp
                    const maxhp = actor.hpMax.getV();
                    const ratio = new Decimal(config.triggerParam).div(E_BattleConfig.ProbabilityBase);
                    const cmpv = maxhp.mul(ratio).floor();
                    if (curv.lessThanOrEqualTo(cmpv)) {
                        return true;
                    }
                }
                break;

            case E_SkillTrigger.ST_200:
                {
                    const curv = actor.hp
                    const maxhp = actor.hpMax.getV();
                    const ratio = new Decimal(config.triggerParam).div(E_BattleConfig.ProbabilityBase);
                    const cmpv = maxhp.mul(ratio).floor();
                    if (curv.greaterThan(cmpv)) {
                        return true;
                    }
                }
                break;

            case E_SkillTrigger.ST_201:
                {
                    const curv = actor.hp
                    const maxhp = actor.hpMax.getV();
                    const ratio = new Decimal(config.triggerParam).div(E_BattleConfig.ProbabilityBase);
                    const cmpv = maxhp.mul(ratio).floor();
                    if (curv.lessThan(cmpv)) {
                        return true;
                    }
                }
                break;

            case E_SkillTrigger.ST_202:
                if (args) {
                    const curv = actor.hp
                    const maxhp = actor.hpMax.getV();
                    const ratio = new Decimal(config.triggerParam).div(E_BattleConfig.ProbabilityBase);
                    const cmpv = maxhp.mul(ratio).floor();
                    if (curv.lessThan(cmpv) && curv.add(args).greaterThanOrEqualTo(cmpv)) {
                        return true;
                    }
                }
                break;

            case E_SkillTrigger.ST_210:
            case E_SkillTrigger.ST_220:
            case E_SkillTrigger.ST_300:
            case E_SkillTrigger.ST_301:
            case E_SkillTrigger.ST_310:
            case E_SkillTrigger.ST_311:
            case E_SkillTrigger.ST_320:
            case E_SkillTrigger.ST_330:
            case E_SkillTrigger.ST_331:
            case E_SkillTrigger.ST_340:
                return true;

            case E_SkillTrigger.ST_341:
                return actor.isHaveShield();

            case E_SkillTrigger.ST_400:
                if (args
                    && (args instanceof BattleSkill)
                    && skill !== args) {
                    if (config.triggerParam === args.config.type) {
                        return true;
                    }
                }
                break;

            case E_SkillTrigger.ST_401:
                if (args
                    && (args instanceof BattleSkill)
                    && config.triggerParam === args.config.id) {
                    return true;
                }
                break;

            default:
                console.error('未实现的被动技能触发类型：' + config.triggerType);
                break;
        }

        //默认返回
        return false;
    }


    /**
    * buf触发类型
    * @param triggerType 
    * @returns 
    */
    public static isSkillEffectTrigger(
        triggerType: E_SkillTrigger
    ): boolean {

        if (triggerType === E_SkillTrigger.ST_110
            || triggerType === E_SkillTrigger.ST_111
            || triggerType === E_SkillTrigger.ST_341) {
            return true;
        }

        return false;
    }
}