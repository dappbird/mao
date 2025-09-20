
import Decimal from "decimal.js";
import { MyDecimal } from "../api/decimal/MyDecimal";
import { DestroyedObj } from "../api/struct/DestroyedObj";
import { HashMap } from "../api/struct/HashMap";
import { E_ActorDp, E_MathDepth } from "../data/defs/server_fight/E_ActorDp";
import { E_SkillEffect } from "../data/defs/server_fight/E_SkillEffect";
import { CDSkillEffect } from "../data/excel/CDSkillEffect";
import { Battle } from "./Battle";
import { BattleActor } from "./BattleActor";
import { BattleRecord } from "./BattleRecord";
import { BattleSkill } from "./BattleSkill";
import { BattleTrigger } from "./BattleTrigger";
import { BattleUtils } from "./BattleUtils";
import { DmgProcess } from "./effects/DmgProcess";
import { HealProcess } from "./effects/HealProcess";
import { ProcessUtils } from "./effects/ProcessUtils";
import { SE_AttrAdd } from "./effects/SE_AttrAdd";
import { SE_Component } from "./effects/SE_Component";
import { SE_LoopDmg } from "./effects/SE_LoopDmg";
import { SE_LoopHeal } from "./effects/SE_LoopHeal";
import { SE_RatioFixed } from "./effects/SE_RatioFixed";
import { SE_Shield } from "./effects/SE_Shield";
import { ShieldProcess } from "./effects/ShieldProcess";



/**
 * 技能效果
 */
export class BattleSkillEffect extends DestroyedObj {

    /**ID */
    public effectId = ++Battle.INS.INC_EFFECT_ID;
    /**配置表 */
    public config: CDSkillEffect = null;
    /**来源 */
    public sender: BattleActor = null;
    /**在谁身上 */
    public recver: BattleActor = null;
    /**技能 */
    public skill: BattleSkill = null;
    /**当前stack */
    public stack = 1;
    /**当前生效 */
    public active = true;

    /**开始时间 */
    public startTime = 0;
    /**开始时间 */
    protected endTime = 0;
    /**组件 */
    protected componentList: SE_Component[] = null;
    /**数值最低更新层级表 */
    protected dpUpdateMap: HashMap<number, number> = null;


    /**
     * 防止外部创建
     */
    private constructor() {
        super();
    }


    /**
     * 释放
     * @returns 
     */
    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        BattleRecord.destroySkillEffect(this);

        if (this.skill && this.skill.actor) {
            this.skill.actor.trigger.removeEffectTrigger(this);
        }

        BattleUtils.clearDpSenderRecver(this.recver, this);
        BattleUtils.destroyListItem(this.componentList);

        //gc
        if (this.dpUpdateMap) {
            this.dpUpdateMap.destroy();
            this.dpUpdateMap = null;
        }

        this.config = null;
        this.sender = null;
        this.recver = null;
        this.skill = null;

        return super.destroy();
    }


    /**
     * 添加组件
     * @param comp 
     */
    public addComponent(comp: SE_Component): void {
        if (!this.componentList) {
            this.componentList = [];
        }
        comp.effect = this;
        this.componentList.push(comp);
    }


    /**
     * 添加来源
     * @param dpType 
     * @param sendFunc 
     * @param depth 
     * @param unActiveV 
     * @returns 
     */
    public addSender(
        dpType: E_ActorDp,
        sendFunc: () => Decimal,
        depth = E_MathDepth.Buf,
        unActiveV = MyDecimal.ZERO
    ): void {

        if (this.destroyed) {
            return;
        }

        const dp = this.recver.getDp(dpType);
        if (!dp) {
            return;
        }

        //更新监听刷新层级
        if (this.dpUpdateMap) {
            const oldDepth = this.dpUpdateMap.get(dpType) || 0;
            if (oldDepth > depth) {
                this.dpUpdateMap.put(dpType, depth);
            }
        }
        else {
            this.dpUpdateMap = new HashMap<number, number>();
            this.dpUpdateMap.put(dpType, depth);
        }

        //添加更新函数
        dp.addSender(depth, () => {
            if (this.destroyed || !this.active) {
                return unActiveV as Decimal;
            }
            ProcessUtils.getSkillRatioFixed(this.skill, this.config, this);
            const sendv = sendFunc() as Decimal;
            return sendv;
        }, this);
    }


    /**
     * 更新有效性
     * @param active 
     * @returns 
     */
    public updateActive(
        active: boolean
    ): void {

        if (this.active === active) {
            return;
        }

        BattleRecord.updateSkillEffectActive(this, active);
        this.active = active;
        this.refreshDpMap();
    }


    /**
     * 更新堆叠层数
     */
    protected updateStack(): void {
        this.stack++;
        BattleRecord.updateSkillEffectStack(this);
        this.refreshDpMap();
    }


    /**
     * 刷新数值回调
     */
    protected refreshDpMap(): void {
        if (this.destroyed || !this.dpUpdateMap) {
            return;
        }

        const ks = this.dpUpdateMap.getKeys();
        if (ks.length === 0) {
            return;
        }

        const vs = this.dpUpdateMap.getValues();

        for (let i = 0, len = vs.length; i < len; i++) {
            const dp = this.recver.getDp(ks[i]);
            if (dp) {
                const depth = vs[i];
                dp.setRefresh(depth);
                dp.refresh();
            }
        }
    }


    /**
     * 更新
     * @param dt 
     */
    public update(
        dt: number
    ): void {

        if (!this.destroyed) {
            BattleUtils.updateListItem(this.componentList, dt);
        }
    }


    /**
     * 处理
     */
    public process(): void {

        BattleUtils.processListItem(this.componentList);

        //自身生命周期结束，释放移除在lateUpdate执行
        const curTime = Battle.INS.passTime;
        if (this.endTime <= curTime) {
            this.destroy();
        }
    }


    /**最后更新 */
    public lateUpdate(): void {
        BattleUtils.clearListDestroyedItem(this.componentList);
    }


    /**
     * 创建buff 
     * @param recver 
     * @param skill 
     */
    public static create(
        recver: BattleActor,
        skill: BattleSkill
    ): void {

        const skillConfig = skill.config;
        const sender = skill.actor;

        this.createEffectList(sender, sender, skill, skillConfig.selfEffects);
        this.createEffectList(sender, recver, skill, skillConfig.enemyEffects);
    }


    /**
     * 根据数组创建buf
     * @param sender 
     * @param recver 
     * @param skill 
     * @param idList 
     */
    private static createEffectList(
        sender: BattleActor,
        recver: BattleActor,
        skill: BattleSkill,
        idList: number[]
    ): void {

        for (let i = 0, len = idList.length; i < len; i++) {
            const config = CDSkillEffect.getData(idList[i]);
            if (config) {
                this.addEffect(sender, recver, skill, config);
                continue;
            }

            if (idList[i] > 0) {
                console.error('找不到SkillEffect: id = ' + idList[i]);
            }
        }
    }


    /**
     * 添加buff
     * @param sender 
     * @param recver 
     * @param skill 
     * @param config 
      */
    public static addEffect(
        sender: BattleActor,
        recver: BattleActor,
        skill: BattleSkill,
        config: CDSkillEffect
    ): void {

        let effect = recver.effectMap ? recver.effectMap.get(config.id) : null;

        //效果生效流程
        if (config.last > 0 && effect && !effect.destroyed) {
            //刷新持续时间
            const newEndTime = Battle.INS.passTime + config.last;
            if (newEndTime > effect.endTime) {
                const oldEndTime = effect.endTime;
                effect.endTime = newEndTime;
                BattleRecord.updateSkillEffectDuration(effect, oldEndTime);
            }

            //更新层级
            if (config.maxStack > 1 && effect.stack < effect.config.maxStack) {
                effect.updateStack();
            }
            return;
        }

        //直接作用类型
        {
            if (DmgProcess.isMyType(config.effectType)) {
                BattleRecord.addSkillEffect(sender, recver, skill, config);
                DmgProcess.process(sender, recver, skill, config);
                return;
            }
            if (HealProcess.isMyType(config.effectType)) {
                BattleRecord.addSkillEffect(sender, recver, skill, config);
                HealProcess.process(sender, recver, skill, config);
                return;
            }
        }

        //直接 + - 魔法值
        if (config.effectType === E_SkillEffect.SE_330
            || config.effectType === E_SkillEffect.SE_331) {
            ProcessUtils.getSkillRatioFixed(skill, config);
            const v = ProcessUtils.skillFixed;
            const isAdd = config.effectType === E_SkillEffect.SE_330;
            recver.setMana(isAdd ? v : v.neg(), skill);
            BattleRecord.addSkillEffect(sender, recver, skill, config);
            return;
        }

        if (config.last === 0 && (!effect || effect.destroyed)) {
            console.error("buf处理出现问题，效果应该有持续时间, effectCfgID = " + config.id + ", skillCfgId = " + skill.config.id);
            return;
        }

        //生成新的
        effect = new BattleSkillEffect();
        if (!recver.effectMap) {
            recver.effectMap = new HashMap<number, BattleSkillEffect>();
        }
        recver.effectMap.put(config.id, effect);

        //初始化
        effect.config = config;
        effect.sender = sender;
        effect.recver = recver;
        effect.startTime = Battle.INS.passTime;
        effect.endTime = effect.startTime + config.last;
        effect.skill = skill;

        //护盾
        if (ShieldProcess.isMyType(config.effectType)) {
            const v = ShieldProcess.getShieldValue(sender, recver, skill, config);
            if (v.greaterThan(MyDecimal.ZERO)) {
                SE_Shield.create(effect, MyDecimal.ZERO);
                BattleRecord.addSkillEffect(sender, recver, skill, config, effect);
            }
            else {
                effect.destroy(); //正常不应该到这边
                effect = null;
            }
            return;
        }

        BattleRecord.addSkillEffect(sender, recver, skill, config, effect);

        //添加进触发器
        if (BattleTrigger.isSkillEffectTrigger(skill.config.triggerType)) {
            skill.actor.trigger.addEffectTrigger(effect);
        }

        //分类buf
        this.createLongTimeEffect(effect);
    }


    /**
     * 创建具有一定实效的buf
     * @param effect 
     */
    private static createLongTimeEffect(
        effect: BattleSkillEffect
    ): void {

        //具体效果生效
        switch (effect.config.effectType) {
            default:
                console.error('未实现的effectType 类型 = ' + effect.config.effectType);
                break;

            //持续伤害1(dot)物理
            case E_SkillEffect.SE_41:
                SE_LoopDmg.create(effect, E_SkillEffect.SE_10, MyDecimal.Second);
                break;

            //持续伤害2(dot)灼烧
            case E_SkillEffect.SE_42:
                SE_LoopDmg.create(effect, E_SkillEffect.SE_11, MyDecimal.Second);
                break;

            //持续伤害3(dot)冰冻
            case E_SkillEffect.SE_43:
                SE_LoopDmg.create(effect, E_SkillEffect.SE_12, MyDecimal.Second);
                break;

            //持续伤害4(dot)雷电
            case E_SkillEffect.SE_44:
                SE_LoopDmg.create(effect, E_SkillEffect.SE_13, MyDecimal.Second);
                break;

            //持续治疗（血量上限）
            case E_SkillEffect.SE_62:
                SE_LoopHeal.create(effect, E_SkillEffect.SE_61, MyDecimal.Second);
                break;

            //无法行动 晕眩
            case E_SkillEffect.SE_100:
                SE_AttrAdd.processBool(effect, E_ActorDp.Vertigo);
                break;

            //攻击提升（物理）
            case E_SkillEffect.SE_210:
                SE_AttrAdd.process(effect, E_ActorDp.phyAtk);
                break;

            //攻击提升（火焰）
            case E_SkillEffect.SE_211:
                SE_AttrAdd.process(effect, E_ActorDp.fireAtk);
                break;

            //攻击提升（冰冻）
            case E_SkillEffect.SE_212:
                SE_AttrAdd.process(effect, E_ActorDp.iceAtk);
                break;

            //攻击提升（雷电）
            case E_SkillEffect.SE_213:
                SE_AttrAdd.process(effect, E_ActorDp.lightAtk);
                break;

            //攻击提升（全部）
            case E_SkillEffect.SE_214:
                {
                    SE_AttrAdd.process(effect, E_ActorDp.phyAtk);
                    SE_AttrAdd.process(effect, E_ActorDp.fireAtk);
                    SE_AttrAdd.process(effect, E_ActorDp.iceAtk);
                    SE_AttrAdd.process(effect, E_ActorDp.lightAtk);
                }
                break;

            //攻击降低（物理）
            case E_SkillEffect.SE_220:
                SE_AttrAdd.process(effect, E_ActorDp.phyAtk, true);
                break;

            //攻击降低（火焰）
            case E_SkillEffect.SE_221:
                SE_AttrAdd.process(effect, E_ActorDp.fireAtk, true);
                break;

            //攻击降低（冰冻）
            case E_SkillEffect.SE_222:
                SE_AttrAdd.process(effect, E_ActorDp.iceAtk, true);
                break;

            //攻击降低（雷电）
            case E_SkillEffect.SE_223:
                SE_AttrAdd.process(effect, E_ActorDp.lightAtk, true);
                break;

            //攻击降低（全部）
            case E_SkillEffect.SE_224:
                {
                    SE_AttrAdd.process(effect, E_ActorDp.phyAtk, true);
                    SE_AttrAdd.process(effect, E_ActorDp.fireAtk, true);
                    SE_AttrAdd.process(effect, E_ActorDp.iceAtk, true);
                    SE_AttrAdd.process(effect, E_ActorDp.lightAtk, true);
                }
                break;

            //防御提升（物理）
            case E_SkillEffect.SE_230:
                SE_AttrAdd.process(effect, E_ActorDp.phyDef);
                break;

            //防御提升（火焰）
            case E_SkillEffect.SE_231:
                SE_AttrAdd.process(effect, E_ActorDp.fireDef);
                break;

            //防御提升（冰冻）
            case E_SkillEffect.SE_232:
                SE_AttrAdd.process(effect, E_ActorDp.iceDef);
                break;

            //防御提升（雷电）
            case E_SkillEffect.SE_233:
                SE_AttrAdd.process(effect, E_ActorDp.lightDef);
                break;

            //防御提升（全部）
            case E_SkillEffect.SE_234:
                {
                    SE_AttrAdd.process(effect, E_ActorDp.phyDef);
                    SE_AttrAdd.process(effect, E_ActorDp.fireDef);
                    SE_AttrAdd.process(effect, E_ActorDp.iceDef);
                    SE_AttrAdd.process(effect, E_ActorDp.lightDef);
                }
                break;

            //防御降低（物理）
            case E_SkillEffect.SE_240:
                SE_AttrAdd.process(effect, E_ActorDp.phyDef, true);
                break;

            //防御降低（火焰）
            case E_SkillEffect.SE_241:
                SE_AttrAdd.process(effect, E_ActorDp.fireDef, true);
                break;

            //防御降低（冰冻）
            case E_SkillEffect.SE_242:
                SE_AttrAdd.process(effect, E_ActorDp.iceDef, true);
                break;

            //防御降低（雷电）
            case E_SkillEffect.SE_243:
                SE_AttrAdd.process(effect, E_ActorDp.lightDef, true);
                break;

            //防御降低（全部）
            case E_SkillEffect.SE_244:
                {
                    SE_AttrAdd.process(effect, E_ActorDp.phyDef, true);
                    SE_AttrAdd.process(effect, E_ActorDp.fireDef, true);
                    SE_AttrAdd.process(effect, E_ActorDp.iceDef, true);
                    SE_AttrAdd.process(effect, E_ActorDp.lightDef, true);
                }
                break;


            //急速提升
            case E_SkillEffect.SE_250:
                SE_AttrAdd.process(effect, E_ActorDp.quick);
                break;

            //急速降低
            case E_SkillEffect.SE_251:
                SE_AttrAdd.process(effect, E_ActorDp.quick, true);
                break;

            //普攻急速提高
            case E_SkillEffect.SE_252:
                SE_AttrAdd.process(effect, E_ActorDp.normalQuick);
                break;

            //普攻急速降低
            case E_SkillEffect.SE_253:
                SE_AttrAdd.process(effect, E_ActorDp.normalQuick, true);
                break;

            //精准提升
            case E_SkillEffect.SE_260:
                SE_AttrAdd.process(effect, E_ActorDp.hit);
                break;

            //精准降低
            case E_SkillEffect.SE_261:
                SE_AttrAdd.process(effect, E_ActorDp.hit, true);
                break;

            //闪避提升
            case E_SkillEffect.SE_270:
                SE_AttrAdd.process(effect, E_ActorDp.dodge);
                break;

            //闪避降低
            case E_SkillEffect.SE_271:
                SE_AttrAdd.process(effect, E_ActorDp.dodge, true);
                break;

            //暴击提升
            case E_SkillEffect.SE_280:
                SE_AttrAdd.process(effect, E_ActorDp.crit);
                break;

            //暴击降低
            case E_SkillEffect.SE_281:
                SE_AttrAdd.process(effect, E_ActorDp.crit, true);
                break;

            //连击提升
            case E_SkillEffect.SE_290:
                SE_AttrAdd.process(effect, E_ActorDp.dribble);
                break;

            //连击降低
            case E_SkillEffect.SE_291:
                SE_AttrAdd.process(effect, E_ActorDp.dribble, true);
                break;

            //格挡提升
            case E_SkillEffect.SE_292:
                SE_AttrAdd.process(effect, E_ActorDp.block);
                break;

            //格挡降低
            case E_SkillEffect.SE_293:
                SE_AttrAdd.process(effect, E_ActorDp.dodge, true);
                break;

            //韧性提升
            case E_SkillEffect.SE_300:
                SE_AttrAdd.process(effect, E_ActorDp.res);
                break;

            //韧性降低
            case E_SkillEffect.SE_301:
                SE_AttrAdd.process(effect, E_ActorDp.res, true);
                break;

            //暴伤提升
            case E_SkillEffect.SE_310:
                SE_AttrAdd.process(effect, E_ActorDp.critDmg);
                break;

            //暴伤减低
            case E_SkillEffect.SE_311:
                SE_AttrAdd.process(effect, E_ActorDp.critDmg, true);
                break;

            //伤害增强
            case E_SkillEffect.SE_320:
                SE_RatioFixed.process(effect, E_ActorDp.ExtraInjuryRatio, E_ActorDp.ExtraInjuryFixed);
                break;

            //伤害降低
            case E_SkillEffect.SE_321:
                SE_RatioFixed.process(effect, E_ActorDp.ExtraReductionRatio, E_ActorDp.ExtraReductionFixed);
                break;

            //免伤提升
            case E_SkillEffect.SE_340:
                SE_RatioFixed.process(effect, E_ActorDp.ImmuneInjuryRatio, E_ActorDp.ImmuneInjuryFixed);
                break;

            //免伤降低
            case E_SkillEffect.SE_341:
                SE_RatioFixed.process(effect, E_ActorDp.ImmuneInjuryRatio, E_ActorDp.ImmuneInjuryFixed, true);
                break;

            //承疗提升
            case E_SkillEffect.SE_350:
                SE_RatioFixed.process(effect, E_ActorDp.HealRatio, E_ActorDp.HealFixed);
                break;

            //承疗降低
            case E_SkillEffect.SE_351:
                SE_RatioFixed.process(effect, E_ActorDp.HealRatio, E_ActorDp.HealFixed, true);
                break;

            //生命恢复加成
            case E_SkillEffect.SE_352:
                SE_AttrAdd.process(effect, E_ActorDp.hpRegen);
                break;

            //魔法恢复加成
            case E_SkillEffect.SE_353:
                SE_AttrAdd.process(effect, E_ActorDp.manaRegen);
                break;

            //免死
            case E_SkillEffect.SE_400:
                SE_AttrAdd.processBool(effect, E_ActorDp.NotDead);
                break;

            //即死
            case E_SkillEffect.SE_401:
                SE_AttrAdd.processBool(effect, E_ActorDp.EnemyHaveToDead);
                break;
        }
    }
}