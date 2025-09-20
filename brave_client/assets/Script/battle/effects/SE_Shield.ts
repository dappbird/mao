import Decimal from "decimal.js";
import { MyDecimal } from "../../api/decimal/MyDecimal";
import { E_SkillTrigger } from "../../data/defs/server_fight/E_SkillTrigger";
import { BattleActor } from "../BattleActor";
import { BattleRecord } from "../BattleRecord";
import { BattleSkillEffect } from "../BattleSkillEffect";
import { SE_Component } from "./SE_Component";


/**
 * 护盾
 */
export class SE_Shield extends SE_Component {

    /**剩余伤害承受值 */
    protected shieldValue = MyDecimal.ZERO;

    /**私有化，外部不能创建 */
    private constructor() {
        super();
    }


    /**
     * 能承受伤害
     */
    public canRecvDmg(): boolean {
        return this.destroyed ? false : this.shieldValue.greaterThan(MyDecimal.ZERO);
    }


    /**
     * 承受伤害
     * @param dmg 
     */
    public recvDmg(
        dmg: Decimal
    ): Decimal {

        const recv = dmg.lessThanOrEqualTo(this.shieldValue) ? dmg : this.shieldValue;
        this.shieldValue = this.shieldValue.sub(recv);
        BattleRecord.shieldRecvDmg(this.effect, recv.toNumber());

        return recv;
    }


    /**处理 */
    public process(): void {

        if (this.shieldValue.greaterThan(MyDecimal.ZERO)) {
            return;
        }

        const recver = this.effect.recver;

        if (this.effect.destroy()) {
            SE_Shield.checkShieldStatus(recver);
        }
    }


    /**
     * 检测护盾拥有状态
     * @param actor 
     */
    private static checkShieldStatus(
        actor: BattleActor
    ): void {

        if (!actor || actor.destroyed) {
            return;
        }

        const have = actor.isHaveShield();
        if (have === actor.haveShield) {
            return;
        }

        BattleRecord.updateActorHaveShield(actor, have);

        actor.haveShield = have;
        actor.trigger.process(E_SkillTrigger.ST_341);
    }


    /**
     * 处理
     * @param effect 
     * @param shieldValue 
     */
    public static create(
        effect: BattleSkillEffect,
        shieldValue: Decimal
    ): void {

        const sh = new SE_Shield();
        sh.shieldValue = shieldValue;
        effect.addComponent(sh);

        const recver = effect.recver;
        if (!recver.shieldList) {
            recver.shieldList = [];
        }
        recver.shieldList.push(sh);

        //触发
        recver.trigger.process(E_SkillTrigger.ST_340);
        SE_Shield.checkShieldStatus(recver);
    }
}