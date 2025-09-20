import { HashMap } from "../api/struct/HashMap";
import { Battle } from "./Battle";


/**
 * 战斗管理
 */
export abstract class BattleManager {

    /**所有正在执行的战斗 */
    public static battleMap = new HashMap<number, Battle>();

    /**
     * 添加战斗
     * @param battle 
     */
    public static addBattle(battle: Battle): void {
        this.battleMap.put(battle.battleId, battle);
    }


    /**
     * 获取战斗
     * @param id 
     * @returns 
     */
    public static getBattle(id: number): Battle {
        const battle = this.battleMap.get(id);
        return battle;
    }


    /**
     * 移除战斗
     * @param id 
     * @returns 
     */
    public static removeBattle(id: number): Battle {
        const battle = this.battleMap.remove(id);
        return battle;
    }


    /**
     * 更新战斗
     * @param dt 
     */
    public static loop(dt: number): void {
        const list = this.battleMap.getValues();
        for (let i = 0, len = list.length; i < len; i++) {
            list[i].update(dt);
        }
    }
}