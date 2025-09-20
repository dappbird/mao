
import Decimal from "decimal.js";
import { DPDecimal } from "../api/decimal/DPDecimal";
import { MyDecimal } from "../api/decimal/MyDecimal";
import { DestroyedObj } from "../api/struct/DestroyedObj";
import { E_GameBaseAttr } from "../data/defs/com/E_GameBaseAttr";
import { E_ActorDp } from "../data/defs/server_fight/E_ActorDp";
import { E_ActorType } from "../data/defs/server_fight/E_ActorType";
import { E_Camp } from "../data/defs/server_fight/E_Camp";

/**
 * 角色数据
 */
export abstract class BattleActorD extends DestroyedObj {

    /**ID */
    public actorId = 0;
    /**阵营 */
    public camp = E_Camp.EnumCount;
    /**类型 */
    public actorType = E_ActorType.EnumCount;
    /**配置id - monster; pet */
    public configId = 0;
    /**等级 */
    public level = 0;

    /**宠物站位 */
    public petPos = 0;

    /**血量 */
    public hp = MyDecimal.ZERO;
    /**蓝量 */
    public mana = MyDecimal.ZERO;
    /**经验 */
    public exp = 0;

    /**拥有护盾 */
    public haveShield = false;

    /**正在释放的主动技能id */
    public releaseActiveSkillId = 0;
    /**正在释放的技能表现结束时间 */
    public releaseActiveSkillEndTime = 0;

    /**可能死亡 */
    public mayBeDead = false;
    /**死亡 */
    public bIsDead = false;

    /**移除时间 */
    public removeTime = 0;
    /**可移除 */
    public bCanRemove = false;

    /**连击未执行 */
    public dribbleNotDone = false;
    /**可连击技能id */
    public dribbleSkillID = 0;
    /**已连续连击次数 */
    public dribbleCount = 0;

    /**hp恢复时间 */
    public hpRecoverTime = 0;
    /**mp恢复时间 */
    public manaRecoverTime = 0;


    ////////////////////////////////////////



    /**物理攻击*/
    public phyAtk: DPDecimal = null;
    /**火焰攻击*/
    public fireAtk: DPDecimal = null;
    /**冰冻攻击*/
    public iceAtk: DPDecimal = null;
    /**闪电攻击*/
    public lightAtk: DPDecimal = null;
    /**物理抗性*/
    public phyDef: DPDecimal = null;
    /**火焰抗性*/
    public fireDef: DPDecimal = null;
    /**冰冻抗性*/
    public iceDef: DPDecimal = null;
    /**闪电抗性*/
    public lightDef: DPDecimal = null;
    /**生命*/
    public hpMax: DPDecimal = null;
    /**魔法 */
    public manaMax: DPDecimal = null;
    /**普攻急速 */
    public normalQuick: DPDecimal = null;
    /**急速*/
    public quick: DPDecimal = null;
    /**精准*/
    public hit: DPDecimal = null;
    /**连击*/
    public dribble: DPDecimal = null;
    /**闪避*/
    public dodge: DPDecimal = null;
    /**暴击*/
    public crit: DPDecimal = null;
    /**韧性*/
    public res: DPDecimal = null;
    /**格挡*/
    public block: DPDecimal = null;
    /**暴击伤害*/
    public critDmg: DPDecimal = null;
    /**生命恢复*/
    public hpRegen: DPDecimal = null;
    /**魔法恢复*/
    public manaRegen: DPDecimal = null;
    /**连击恢复*/
    public dribbleRegen: DPDecimal = null;
    /**闪避恢复*/
    public dodgeRegen: DPDecimal = null;
    /**暴击恢复*/
    public critRegen: DPDecimal = null;
    /**格挡恢复*/
    public blockRegen: DPDecimal = null;
    /**物理攻击百分比加成*/
    public phyAtkPercent: DPDecimal = null;
    /**火焰攻击百分比加成*/
    public fireAtkPercent: DPDecimal = null;
    /**冰冻攻击百分比加成*/
    public iceAtkPercent: DPDecimal = null;
    /**闪电攻击百分比加成*/
    public lightAtkPercent: DPDecimal = null;

    /**生命百分比加成 */
    public hpPercent: DPDecimal = null;
    /**魔法值百分比加成 */
    public manaPercent: DPDecimal = null;
    /**生命恢复加成 */
    public hpRegenPercent: DPDecimal = null;
    /**魔法恢复加成 */
    public manaRegenPercent: DPDecimal = null;
    /**连击恢复加成 */
    public dribbleRegenPercent: DPDecimal = null;
    /**闪避恢复加成 */
    public dodgeRegenPercent: DPDecimal = null;
    /**暴击恢复加成 */
    public critRegenPercent: DPDecimal = null;
    /**格挡恢复加成 */
    public blockRegenPercent: DPDecimal = null;


    /**从excel数据读取结束 */
    public excelEnd: DPDecimal = null;

    //logic add

    /**免伤-固定值 */
    public immuneInjuryFixed: DPDecimal = null;
    /**免伤-系数值 */
    public immuneInjuryRatio: DPDecimal = null;

    /**额外伤害-固定值 */
    public extraInjuryFixed: DPDecimal = null;
    /**额外伤害-系数值 */
    public extraInjuryRatio: DPDecimal = null;
    /**额外减免-固定值 */
    public extraReductionFixed: DPDecimal = null;
    /**额外减免-系数值 */
    public extraReductionRatio: DPDecimal = null;

    /**医疗提升-系数值 */
    public healRatio: DPDecimal = null;
    /**医疗提升-固定值 */
    public healFixed: DPDecimal = null;

    /**眩晕 */
    public vertigo: DPDecimal = null;
    /**免死 */
    public notDead: DPDecimal = null;
    /**即死 */
    public enemyHaveToDead: DPDecimal = null;

    /**hp恢复时间 */
    public hpRecoverTimeCD: DPDecimal = null;
    /**mp恢复时间 */
    public manaRecoverTimeCD: DPDecimal = null;



    /**
    * 构造函数
    */
    public constructor() {
        super();
        this.resetData();
    }

    /**
    * 重置数据
    */
    public resetData(): void {
        //
        this.actorId = 0;
        this.camp = E_Camp.EnumCount;
        this.actorType = E_ActorType.EnumCount;
        this.configId = 0;
        this.level = 0;
        this.petPos = 0;
        this.hp = MyDecimal.ZERO;
        this.mana = MyDecimal.ZERO;
        this.exp = 0;
        this.haveShield = false;
        this.releaseActiveSkillId = 0;
        this.releaseActiveSkillEndTime = 0;
        this.mayBeDead = false;
        this.bIsDead = false;
        this.removeTime = 0;
        this.bCanRemove = false;
        this.dribbleNotDone = false;
        this.dribbleSkillID = 0;
        this.dribbleCount = 0;
        this.hpRecoverTime = 0;
        this.manaRecoverTime = 0;

        //

        this.phyAtk?.destroy();
        this.fireAtk?.destroy();
        this.iceAtk?.destroy();
        this.lightAtk?.destroy();
        this.phyDef?.destroy();
        this.fireDef?.destroy();
        this.iceDef?.destroy();
        this.lightDef?.destroy();
        this.hpMax?.destroy();
        this.manaMax?.destroy();
        this.normalQuick?.destroy();
        this.quick?.destroy();
        this.hit?.destroy();
        this.dribble?.destroy();
        this.dodge?.destroy();
        this.crit?.destroy();
        this.res?.destroy();
        this.block?.destroy();
        this.critDmg?.destroy();
        this.hpRegen?.destroy();
        this.manaRegen?.destroy();
        this.dribbleRegen?.destroy();
        this.dodgeRegen?.destroy();
        this.critRegen?.destroy();
        this.blockRegen?.destroy();
        this.phyAtkPercent?.destroy();
        this.fireAtkPercent?.destroy();
        this.iceAtkPercent?.destroy();
        this.lightAtkPercent?.destroy();
        this.hpPercent?.destroy();
        this.manaPercent?.destroy();
        this.hpRegenPercent?.destroy();
        this.manaRegenPercent?.destroy();
        this.dribbleRegenPercent?.destroy();
        this.dodgeRegenPercent?.destroy();
        this.critRegenPercent?.destroy();
        this.blockRegenPercent?.destroy();
        // this.excelEnd?.destroy();
        this.immuneInjuryFixed?.destroy();
        this.immuneInjuryRatio?.destroy();
        this.extraInjuryFixed?.destroy();
        this.extraInjuryRatio?.destroy();
        this.extraReductionFixed?.destroy();
        this.extraReductionRatio?.destroy();
        this.healRatio?.destroy();
        this.healFixed?.destroy();
        this.vertigo?.destroy();
        this.notDead?.destroy();
        this.enemyHaveToDead?.destroy();
        this.hpRecoverTimeCD?.destroy();
        this.manaRecoverTimeCD?.destroy();

        //

        this.phyAtk = DPDecimal.create();
        this.fireAtk = DPDecimal.create();
        this.iceAtk = DPDecimal.create();
        this.lightAtk = DPDecimal.create();
        this.phyDef = DPDecimal.create();
        this.fireDef = DPDecimal.create();
        this.iceDef = DPDecimal.create();
        this.lightDef = DPDecimal.create();
        this.hpMax = DPDecimal.create();
        this.manaMax = DPDecimal.create();
        this.normalQuick = DPDecimal.create();
        this.quick = DPDecimal.create();
        this.hit = DPDecimal.create();
        this.dribble = DPDecimal.create();
        this.dodge = DPDecimal.create();
        this.crit = DPDecimal.create();
        this.res = DPDecimal.create();
        this.block = DPDecimal.create();
        this.critDmg = DPDecimal.create();
        this.hpRegen = DPDecimal.create();
        this.manaRegen = DPDecimal.create();
        this.dribbleRegen = DPDecimal.create();
        this.dodgeRegen = DPDecimal.create();
        this.critRegen = DPDecimal.create();
        this.blockRegen = DPDecimal.create();
        this.phyAtkPercent = DPDecimal.create();
        this.fireAtkPercent = DPDecimal.create();
        this.iceAtkPercent = DPDecimal.create();
        this.lightAtkPercent = DPDecimal.create();
        this.hpPercent = DPDecimal.create();
        this.manaPercent = DPDecimal.create();
        this.hpRegenPercent = DPDecimal.create();
        this.manaRegenPercent = DPDecimal.create();
        this.dribbleRegenPercent = DPDecimal.create();
        this.dodgeRegenPercent = DPDecimal.create();
        this.critRegenPercent = DPDecimal.create();
        this.blockRegenPercent = DPDecimal.create();
        // this.excelEnd = DPDecimal.create();
        this.immuneInjuryFixed = DPDecimal.create();
        this.immuneInjuryRatio = DPDecimal.create();
        this.extraInjuryFixed = DPDecimal.create();
        this.extraInjuryRatio = DPDecimal.create();
        this.extraReductionFixed = DPDecimal.create();
        this.extraReductionRatio = DPDecimal.create();
        this.healRatio = DPDecimal.create();
        this.healFixed = DPDecimal.create();
        this.vertigo = DPDecimal.create();
        this.notDead = DPDecimal.create();
        this.enemyHaveToDead = DPDecimal.create();
        this.hpRecoverTimeCD = DPDecimal.create();
        this.manaRecoverTimeCD = DPDecimal.create();
    }


    /**
     * 获取基础类型对应的数值
     * @param idx 
     * @param tipNull
     * @returns 
     */
    public getMathValueDecial(
        idx: E_GameBaseAttr,
        tipNull = true
    ): DPDecimal {

        switch (idx) {
            case E_GameBaseAttr.phyAtk: return this.phyAtk;
            case E_GameBaseAttr.fireAtk: return this.fireAtk;
            case E_GameBaseAttr.iceAtk: return this.iceAtk;
            case E_GameBaseAttr.lightAtk: return this.lightAtk;
            case E_GameBaseAttr.phyDef: return this.phyDef;
            case E_GameBaseAttr.fireDef: return this.fireDef;
            case E_GameBaseAttr.iceDef: return this.iceDef;
            case E_GameBaseAttr.lightDef: return this.lightDef;
            case E_GameBaseAttr.hp: return this.hpMax;
            case E_GameBaseAttr.mana: return this.manaMax;
            case E_GameBaseAttr.normalQuick: return this.normalQuick;
            case E_GameBaseAttr.quick: return this.quick;
            case E_GameBaseAttr.hit: return this.hit;
            case E_GameBaseAttr.dribble: return this.dribble;
            case E_GameBaseAttr.dodge: return this.dodge;
            case E_GameBaseAttr.crit: return this.crit;
            case E_GameBaseAttr.res: return this.res;
            case E_GameBaseAttr.block: return this.block;
            case E_GameBaseAttr.critDmg: return this.critDmg;
            case E_GameBaseAttr.hpRegen: return this.hpRegen;
            case E_GameBaseAttr.manaRegen: return this.manaRegen;
            case E_GameBaseAttr.dribbleRegen: return this.dribbleRegen;
            case E_GameBaseAttr.dodgeRegen: return this.dodgeRegen;
            case E_GameBaseAttr.critRegen: return this.critRegen;
            case E_GameBaseAttr.blockRegen: return this.blockRegen;
            case E_GameBaseAttr.phyAtkPercent: return this.phyAtkPercent;
            case E_GameBaseAttr.fireAtkPercent: return this.fireAtkPercent;
            case E_GameBaseAttr.iceAtkPercent: return this.iceAtkPercent;
            case E_GameBaseAttr.lightAtkPercent: return this.lightAtkPercent;
            case E_GameBaseAttr.hpPercent: return this.hpPercent;
            case E_GameBaseAttr.manaPercent: return this.manaPercent;
            case E_GameBaseAttr.hpRegenPercent: return this.hpRegenPercent;
            case E_GameBaseAttr.manaRegenPercent: return this.manaRegenPercent;
            case E_GameBaseAttr.dribbleRegenPercent: return this.dribbleRegenPercent;
            case E_GameBaseAttr.dodgeRegenPercent: return this.dodgeRegenPercent;
            case E_GameBaseAttr.critRegenPercent: return this.critRegenPercent;
            case E_GameBaseAttr.blockRegenPercent: return this.blockRegenPercent;

            default:
                break;
        }

        if (tipNull) {
            console.error('battle actor math dp type may be forget, idx = ' + idx);
        }

        return null;
    }


    /**
    * 获取基础类型对应的数值
    * @param idx 
    * @param tipNull
    * @returns 
    */
    public getDp(
        idx: E_ActorDp,
        tipNull = true
    ): DPDecimal {

        if (idx > E_ActorDp.ExcelStart && idx < E_ActorDp.ExcelEnd) {
            const dp = this.getMathValueDecial(idx as number);
            return dp;
        }

        switch (idx) {
            case E_ActorDp.ImmuneInjuryFixed: return this.immuneInjuryFixed;
            case E_ActorDp.ImmuneInjuryRatio: return this.immuneInjuryRatio;
            case E_ActorDp.ExtraInjuryFixed: return this.extraInjuryFixed;
            case E_ActorDp.ExtraInjuryRatio: return this.extraInjuryRatio;
            case E_ActorDp.ExtraReductionFixed: return this.extraReductionFixed;
            case E_ActorDp.ExtraReductionRatio: return this.extraReductionRatio;
            case E_ActorDp.HealRatio: return this.healRatio;
            case E_ActorDp.HealFixed: return this.healFixed;
            case E_ActorDp.Vertigo: return this.vertigo;
            case E_ActorDp.NotDead: return this.notDead;
            case E_ActorDp.EnemyHaveToDead: return this.enemyHaveToDead;
            case E_ActorDp.HpRecoverTime: return this.hpRecoverTimeCD;
            case E_ActorDp.ManaRecoverTime: return this.manaRecoverTimeCD;

            default:
                break;
        }

        if (tipNull) {
            console.error('battle actor math dp type may be forget, idx = ' + idx);
        }

        return null;
    }
}