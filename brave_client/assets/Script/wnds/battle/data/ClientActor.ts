import { DataBase } from "../../../api/struct/DataBase";
import { E_Camp } from "../../../data/defs/server_fight/E_Camp";
import { BattleActorInitValue } from "../../../data/struct/BattleActorInitValue";
import { BattleReportRole } from "../../../data/struct/BattleReportRole";


/**
 * 战斗数值枚举
 */
export const enum E_ClientActorAttr {
    /**角色id */
    ActorId,
    /**阵营 */
    Camp,
    /**类型 */
    ActorType,
    /**宠物阵位 */
    PetPos,

    /**血量 */
    Hp,
    /**最大血量 */
    HpMax,
    /**蓝量 */
    Mana,
    /**最大蓝量 */
    ManaMax,

    /**枚举数量 */
    EnumCount
}



/**
 * 战斗数据-角色
 */
export class ClientActor extends DataBase {

    /**初始角色数据 */
    public reportRole: BattleReportRole = null;

    public constructor(actorId: number, camp: E_Camp, role: BattleReportRole) {
        super(E_ClientActorAttr.EnumCount, 0);
        this.reportRole = role;

        const myAttrs = this.attrs;
        myAttrs[E_ClientActorAttr.ActorId] = actorId;
        myAttrs[E_ClientActorAttr.Camp] = camp;
        myAttrs[E_ClientActorAttr.ActorType] = role.actor.actorType;
        myAttrs[E_ClientActorAttr.PetPos] = role.actor.petPos;
    }


    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        this.reportRole = null;

        return super.destroy();
    }


    /**
     * 初始化
     */
    public initv(v: BattleActorInitValue): void {
        const myAttrs = this.attrs;
        myAttrs[E_ClientActorAttr.Hp] = myAttrs[E_ClientActorAttr.HpMax] = v.hp;
        myAttrs[E_ClientActorAttr.Mana] = myAttrs[E_ClientActorAttr.ManaMax] = v.mana;
    }
}