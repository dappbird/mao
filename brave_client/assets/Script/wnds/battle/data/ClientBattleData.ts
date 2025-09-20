import { IAsync } from "../../../api/event/IAsync";
import { DataBase } from "../../../api/struct/DataBase";
import { HashMap } from "../../../api/struct/HashMap";
import { E_ActorType } from "../../../data/defs/server_fight/E_ActorType";
import { E_BattleAttr } from "../../../data/defs/server_fight/E_BattleAttr";
import { E_Camp } from "../../../data/defs/server_fight/E_Camp";
import { BattleDatabase } from "../../../data/struct/BattleDatabase";
import { BattleInitValue } from "../../../data/struct/BattleInitValue";
import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { ClientActor, E_ClientActorAttr } from "./ClientActor";




/**
 * 战斗数值枚举
 */
export const enum E_ClientBattleDataAttr {
    /**过去时间 */
    PassTime,
    /**播放时间 */
    PlayTime,
    /**播放速度 */
    PlaySpeed,
    /**世界BOSS受伤累计 */
    EnemyHurtCount,

    /**枚举数量 */
    EnumCount
}



/**
 * 战斗数据
 */
export class ClientBattleData extends DataBase {

    /**数据 */
    public db: BattleDatabase = BattleDatabase.create();
    /**初始化值 */
    public initv: BattleInitValue = null;
    /**所有角色 */
    public actorMap = new HashMap<number, ClientActor>();

    public constructor() {
        super(E_ClientBattleDataAttr.EnumCount, 0);

        const myAttrs = this.attrs;
        myAttrs[E_ClientBattleDataAttr.PlaySpeed] = 1;

        //监听数据
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleAttrsUpdate), this, (id: number, v: number) => {
            if (id === E_BattleAttr.MonsterHurtCount) {
                myAttrs[E_ClientBattleDataAttr.EnemyHurtCount] = v;
            }
        });
    }


    public destroy(): boolean {
        if (this._destroyed) {
            return false;
        }

        if (this.db) {
            this.db.destroy();
            this.db = null;
        }

        if (this.initv) {
            this.initv.destroy();
            this.initv = null;
        }

        if (this.actorMap) {
            const vs = this.actorMap.getValues();
            for (let i = vs.length - 1; i >= 0; i--) {
                vs[i].destroy();
            }
            this.actorMap.clear();
            this.actorMap = null;
        }

        return super.destroy();
    }


    /**
     * 获取对方id
     * @param actorId 
     * @returns 
     */
    public getEnemyActorId(actorId: number): number {

        const myActor = this.actorMap.get(actorId);

        if (myActor) {
            const myCamp = myActor.attrs[E_ClientActorAttr.Camp];
            const clientActorList = this.actorMap.getValues();

            for (let i = clientActorList.length - 1; i >= 0; i--) {
                const attrs = clientActorList[i].attrs;
                if (attrs[E_ClientActorAttr.Camp] !== myCamp
                    && attrs[E_ClientActorAttr.ActorType] !== E_ActorType.Pet) {
                    return attrs[E_ClientActorAttr.ActorId];
                }
            }
        }

        return -1;
    }



    /**
    * 获取对方id
    * @param actorId 
    * @returns 
    */
    public getCampActorIdList(
        actorId: number,
        self: boolean,
        outs: number[] = []
    ): number[] {

        const myActor = this.actorMap.get(actorId);

        if (myActor) {
            const myCamp = myActor.attrs[E_ClientActorAttr.Camp];
            const clientActorList = this.actorMap.getValues();

            for (let i = clientActorList.length - 1; i >= 0; i--) {
                const attrs = clientActorList[i].attrs;
                if ((self && attrs[E_ClientActorAttr.Camp] === myCamp)
                    || (!self && attrs[E_ClientActorAttr.Camp] !== myCamp)) {
                    outs.push(attrs[E_ClientActorAttr.ActorId]);
                }
            }
        }

        return outs;
    }


    /**
   * 获取对方id
   * @param camp 
   * @returns 
   */
    public getCampPlayerActorId(
        camp: E_Camp
    ): number {

        const vs = this.actorMap.getValues();

        for (let i = vs.length - 1; i >= 0; i--) {
            const myattrs = vs[i].attrs;
            if (myattrs[E_ClientActorAttr.Camp] === camp
                && myattrs[E_ClientActorAttr.ActorType] !== E_ActorType.Pet) {
                return myattrs[E_ClientActorAttr.ActorId];
            }
        }

        return 0;
    }
}