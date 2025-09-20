import { E_ActorAttr } from "../data/defs/server_fight/E_ActorAttr";
import { E_BattleAttr } from "../data/defs/server_fight/E_BattleAttr";
import { E_BattleNumUpdate, E_BattleRecordType, E_BRI_CommonCmd, E_BRI_CommonMain } from "../data/defs/server_fight/E_BattleRecordType";
import { CDSkillEffect } from "../data/excel/CDSkillEffect";
import { BattleFightParam } from "../data/struct/BattleFightParam";
import { BattleRecordItem } from "../data/struct/BattleRecordItem";
import { BriBlock } from "../data/struct/BriBlock";
import { BriCommon } from "../data/struct/BriCommon";
import { BriCrit } from "../data/struct/BriCrit";
import { BriDodge } from "../data/struct/BriDodge";
import { BriDribble } from "../data/struct/BriDribble";
import { BriNumberUpdate } from "../data/struct/BriNumberUpdate";
import { BriReleaseSkill } from "../data/struct/BriReleaseSkill";
import { BriSkillEffectAdd } from "../data/struct/BriSkillEffectAdd";
import { Battle } from "./Battle";
import { BattleActor } from "./BattleActor";
import { BattleSkill } from "./BattleSkill";
import { BattleSkillEffect } from "./BattleSkillEffect";



/**
 * 战斗事件记录
 */
export abstract class BattleRecord {


    /**
     * 创建记录详情
     * @returns 
     */
    private static createRecordItem(): BattleRecordItem {
        const item = BattleRecordItem.create();
        item.id = ++Battle.INS.INC_RECORD_ITEM_ID;
        Battle.INS.getRecordFrame().putItem(item.id, item);
        return item;
    }


    /**
     * 释放技能
     * @param skill 
     * @param dribble 
     */
    public static releaseSkill(skill: BattleSkill, dribble: boolean): void {
        if (!skill.actor) {
            return;
        }

        const bri = BriReleaseSkill.create();
        bri.actorId = skill.actor.actorId;
        bri.skillId = skill.skillId;
        bri.skillConfigId = skill.config.id;
        bri.dribble = dribble;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.ReleaseSkill;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 更新生命值
     * @param actor 
     * @param v 
     * @param trueV 
     * @param fromType 
     * @param param 
     */
    public static updateHp(
        actor: BattleActor,
        v: number,
        trueV: number,
        fromType: number,
        param: BattleFightParam
    ): void {

        const bri = BriNumberUpdate.create();
        bri.actorId = actor.actorId;
        bri.attrType = E_BattleNumUpdate.Attr;
        bri.numType = E_ActorAttr.Hp;
        bri.curv = actor.hp.floor().toNumber();
        bri.maxv = actor.hpMax.getV().floor().toNumber();
        bri.updatev = v;
        bri.trueUpdatev = trueV;
        bri.fromType = fromType;
        if (param) {
            bri.param.parse(param.stringify(true));
        }

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.NumberUpdate;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 更新魔法值
     * @param actor 
     * @param v 
     */
    public static updateMana(actor: BattleActor, v: number, trueV: number): void {

        const bri = BriNumberUpdate.create();
        bri.actorId = actor.actorId;
        bri.attrType = E_BattleNumUpdate.Attr;
        bri.numType = E_ActorAttr.Mana;
        bri.curv = actor.mana.floor().toNumber();
        bri.maxv = actor.manaMax.getV().floor().toNumber();
        bri.updatev = v;
        bri.trueUpdatev = trueV;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.NumberUpdate;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 更新boss受到的伤害
     * @param count 
     */
    public static updateMonsterHurtCount(
        count: number
    ): void {

        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.Battle;
        bri.id = E_BattleAttr.MonsterHurtCount;
        bri.cmd = E_BRI_CommonCmd.Update;
        bri.numv = count;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 添加效果
     * @param sender 
     * @param recver 
     * @param skill 
     * @param config 
     * @param effect 
     */
    public static addSkillEffect(
        sender: BattleActor,
        recver: BattleActor,
        skill: BattleSkill,
        config: CDSkillEffect,
        effect?: BattleSkillEffect
    ): void {

        if (!skill.actor || !sender || !recver) {
            return;
        }

        const bri = BriSkillEffectAdd.create();
        const base = bri.base;

        base.sendActorId = sender.actorId;
        base.recvActorId = recver.actorId;
        base.skillId = skill.skillId;
        base.skillConfigId = skill.config.id;
        base.effectId = effect ? effect.effectId : 0;
        base.effectConfigId = config.id;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.SkillEffectAdd;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 更新buf时长
     * @param effect 
     * @param old 
     */
    public static updateSkillEffectDuration(effect: BattleSkillEffect, old: number): void {
        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.SkillEffect;
        bri.id = effect.effectId;
        bri.numv = effect.endTime;
        bri.cmd = E_BRI_CommonCmd.EndTimeUpdate;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * buff层数 更新
     * @param effect 
     */
    public static updateSkillEffectStack(effect: BattleSkillEffect): void {
        // this.isPrintLog && this.addLog(this.getEffectDesc(effect) + "叠加到第 " + effect.stack + " 层");
    }


    /**
     * buff释放
     * @param effect 
     */
    public static destroySkillEffect(effect: BattleSkillEffect): void {

        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.SkillEffect;
        bri.id = effect.effectId;
        bri.cmd = E_BRI_CommonCmd.Destroy;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * buff生效失效
     * @param effect 
     * @param active 
     */
    public static updateSkillEffectActive(
        effect: BattleSkillEffect,
        active: boolean
    ): void {

        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.SkillEffect;
        bri.id = effect.effectId;
        bri.cmd = active ? E_BRI_CommonCmd.Active : E_BRI_CommonCmd.Native;
        bri.numv = effect.config.id;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 状态值更新报告
     * @param actor 
     * @param v 
     * @param idx 
     */
    public static updateActorDpNum(actor: BattleActor, idx: number, v: number): void {
        // this.isPrintLog && this.addLog(this.getActorDesc(actor) + "状态数值 (idx = " + idx + ") = " + v);
    }


    /**
     * 效果未触发
     * @param skill 
     * @param recver 
     * @param effectConfig 
     */
    public static skillEffectUnTrigger(skill: BattleSkill, recver: BattleActor, effectConfig: CDSkillEffect): void {
        // this.isPrintLog && this.addLog(this.getActorDesc(skill.actor) + " -> " + this.getActorDesc(recver) + " 的效果(id = " + effectConfig.id + ") 未触发（概率判定）");
    }


    /**
     * 连击
     * @param recver 
     * @param skill 
     * @param effectConfig 
     * @param effectType 
     */
    public static dribble(
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect,
        effectType: number
    ): void {

        if (!skill.actor || !recver) {
            return;
        }

        const bri = BriDribble.create();
        const base = bri.base;

        base.sendActorId = skill.actor.actorId;
        base.recvActorId = recver.actorId;
        base.skillId = skill.skillId;
        base.skillConfigId = skill.config.id;
        base.effectConfigId = effectConfig.id;
        bri.effectType = effectType;
        bri.dribbleCount = skill.actor.dribbleCount;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Dribble;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
    * 闪避
    * @param recver 
    * @param skill 
    * @param effectConfig 
    */
    public static dodge(
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect
    ): void {

        if (!skill.actor || !recver) {
            return;
        }

        const bri = BriDodge.create();
        const base = bri.base;

        base.sendActorId = skill.actor.actorId;
        base.recvActorId = recver.actorId;
        base.skillId = skill.skillId;
        base.skillConfigId = skill.config.id;
        base.effectConfigId = effectConfig.id;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Dodge;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 格挡
     * @param recver 
     * @param skill 
     * @param effectConfig 
     */
    public static block(
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect,
        ratio: number
    ): void {

        if (!skill.actor || !recver) {
            return;
        }

        const bri = BriBlock.create();
        const base = bri.base;
        base.sendActorId = skill.actor.actorId;
        base.recvActorId = recver.actorId;
        base.skillId = skill.skillId;
        base.skillConfigId = skill.config.id;
        base.effectConfigId = effectConfig.id;
        bri.ratio = ratio * 10000;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Block;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 暴击
     * @param recver 
     * @param skill 
     * @param effectConfig 
     * @param crit 
     */
    public static crit(
        recver: BattleActor,
        skill: BattleSkill,
        effectConfig: CDSkillEffect,
        crit: number
    ): void {

        if (!skill.actor || !recver) {
            return;
        }

        const bri = BriCrit.create();
        const base = bri.base;
        base.sendActorId = skill.actor.actorId;
        base.recvActorId = recver.actorId;
        base.skillId = skill.skillId;
        base.skillConfigId = skill.config.id;
        base.effectConfigId = effectConfig.id;
        bri.crit = crit * 10000;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Crit;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 护盾拥有状态更新
     * @param actor 
     */
    public static updateActorHaveShield(
        actor: BattleActor,
        have: boolean
    ): void {

        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.Shield;
        bri.id = actor.actorId;
        bri.cmd = E_BRI_CommonCmd.Active;
        bri.numv = have ? 1 : 0;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 护盾吸收伤害
     * @param effect 
     * @param recvDmg 
     */
    public static shieldRecvDmg(
        effect: BattleSkillEffect,
        recvDmg: number
    ): void {

        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.Shield;
        bri.id = effect.recver.actorId;
        bri.cmd = E_BRI_CommonCmd.RecvDmg;
        bri.numv = recvDmg;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 触发即死
     * @param recver 
     * @param skill 
     * @param effectConfig 
     */
    public static haveToDie(recver: BattleActor, skill: BattleSkill, effectConfig: CDSkillEffect): void {
        // this.isPrintLog && this.addLog(this.getActorDesc(skill.actor) + " -> " + this.getActorDesc(recver) + " 的效果(id = " + effectConfig.id + ") 触发 即死 ");
    }


    /**
     * 触发器触发
     * @param skill 
     * @param active 
     * @param isFromSkill
     */
    public static trigger(skill: BattleSkill, active: boolean, isFromSkill: boolean): void {
        // if (isFromSkill) {
        //     this.isPrintLog && this.addLog(this.getSkillDesc(skill) + " 触发 triggerType = " + skill.config.triggerType);
        // }
        // else {
        //     this.isPrintLog && this.addLog(this.getSkillDesc(skill) + " 触发 状态变更 = " + active);
        // }
    }


    /**
     * 角色阵亡
     * @param actor 
     */
    public static actorDead(actor: BattleActor): void {
        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.Actor;
        bri.id = actor.actorId;
        bri.cmd = E_BRI_CommonCmd.Dead;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 角色释放
     * @param actor 
     */
    public static actorDestroy(actor: BattleActor): void {
        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.Actor;
        bri.id = actor.actorId;
        bri.cmd = E_BRI_CommonCmd.Destroy;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 战斗结束
     * @param win 
     */
    public static battleComplete(win: boolean): void {
        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.Battle;
        bri.id = Battle.INS.battleId;
        bri.cmd = E_BRI_CommonCmd.Complete;
        bri.numv = win ? 1 : 0;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
     * 随机事件生效
     * @param configId 
     */
    public static randomEventActive(actor: BattleActor, configId: number): void {
        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.RandomEvent;
        bri.id = actor.actorId;
        bri.cmd = E_BRI_CommonCmd.Active;
        bri.numv = configId;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }


    /**
    * 随机事件失效
    * @param configId 
    */
    public static randomEventNative(actor: BattleActor, configId: number): void {
        const bri = BriCommon.create();
        bri.type = E_BRI_CommonMain.RandomEvent;
        bri.id = actor.actorId;
        bri.cmd = E_BRI_CommonCmd.Native;
        bri.numv = configId;

        const item = this.createRecordItem();
        item.briType = E_BattleRecordType.Common;
        item.content = bri.stringify(true);

        bri.destroy();
    }
}