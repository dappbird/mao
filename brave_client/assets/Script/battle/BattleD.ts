import { DestroyedObj } from "../api/struct/DestroyedObj";
import { E_BattleReportType } from "../data/defs/battle/E_BattleReportType";
import { E_BattleAttr } from "../data/defs/server_fight/E_BattleAttr";
import { E_Camp } from "../data/defs/server_fight/E_Camp";


/**
 * 战斗数据
 */
export abstract class BattleD extends DestroyedObj {

    /**战场id */
    public battleId = 0;
    /**战斗结束 */
    public complete = false;
    /**胜利方 */
    public winCamp = E_Camp.EnumCount;

    /**左边玩家id */
    public leftPlayerId = -1;
    /**右边玩家id */
    public rightPlayerId = -1;

    /**战斗类型 */
    public REPORT_TYPE = E_BattleReportType.EnumCount;
    /**自增角色ID */
    public INC_ACTOR_ID = 0;
    /**自增技能ID */
    public INC_SKILL_ID = 0;
    /**自增BUF ID */
    public INC_EFFECT_ID = 0;
    /**自增Item ID */
    public INC_RECORD_ITEM_ID = 0;

    /**左边角色数(非宠) */
    public leftActorCount = 0;
    /**右边角色数(非宠) */
    public rightActorCount = 0;

    /**播放速度 */
    public playSpeed = 1;
    /**持续战斗时间 */
    public passTime = 0;
    /**未使用时间 */
    public unUseTime = 0;
    /**阵营全部阵亡时间 */
    public campAllDeadTime = 0;

    /**世界boss怪物受伤统计 */
    public monsterHurtCount = 0;
    /**世界boss挑战间隔 */
    public worldBossChallengeDuraction = 0;
    /**竞技场挑战间隔 */
    public arenaChallengeDuraction = 0;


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
        this.battleId = 0;
        this.complete = false;
        this.winCamp = E_Camp.EnumCount;
        this.leftPlayerId = -1;
        this.rightPlayerId = -1;
        this.REPORT_TYPE = E_BattleReportType.EnumCount;
        this.INC_ACTOR_ID = 0;
        this.INC_SKILL_ID = 0;
        this.INC_EFFECT_ID = 0;
        this.INC_RECORD_ITEM_ID = 0;
        this.leftActorCount = 0;
        this.rightActorCount = 0;
        this.playSpeed = 1;
        this.passTime = 0;
        this.unUseTime = 0;
        this.campAllDeadTime = 0;
        this.monsterHurtCount = 0;
        this.worldBossChallengeDuraction = 0;
        this.arenaChallengeDuraction = 0;
    }


    /**获取数据 */
    public getAttribute(): number[] {

        const attrs = [];
        attrs[E_BattleAttr.BattleID] = this.battleId;
        attrs[E_BattleAttr.WinCamp] = this.winCamp;
        attrs[E_BattleAttr.LeftPlayerId] = this.leftPlayerId;
        attrs[E_BattleAttr.REPORT_TYPE] = this.REPORT_TYPE;
        attrs[E_BattleAttr.PassTime] = this.passTime;
        attrs[E_BattleAttr.MonsterHurtCount] = this.monsterHurtCount;

        return attrs;
    }
}