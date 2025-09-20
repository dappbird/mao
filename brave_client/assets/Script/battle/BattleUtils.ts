
import Decimal from "decimal.js";
import { HashMap } from "../api/struct/HashMap";
import { E_ActorDp } from "../data/defs/server_fight/E_ActorDp";
import { Battle } from "./Battle";
import { BattleActor } from "./BattleActor";



/**
 * 工具
 */
export abstract class BattleUtils {


    /**
     * 清除数据关联
     * @param actor 
     * @param caller 
     */
    public static clearDpSenderRecver(
        actor: BattleActor,
        caller: any
    ): void {

        if (!caller) {
            return;
        }

        for (let i = 0, len = E_ActorDp.EnumCount; i < len; i++) {
            const dp = actor.getDp(i, false);
            if (dp) {
                dp.removeSender(caller);
                dp.removeRecver(caller);
            }
        }
    }


    /**
    * 调用执行
    * @param map 
    * @param checkDestroyed 
    */
    public static processMapItem<K, V>(
        map: HashMap<K, V>,
        checkDestroyed = true
    ): void {

        if (map) {
            this.processListItem(map.getValues(), checkDestroyed);
        }
    }


    /**
     * 调用更新
     * @param map 
     * @param args 
     * @param checkDestroyed 
     */
    public static updateMapItem<K, V>(
        map: HashMap<K, V>,
        args?: any,
        checkDestroyed = true
    ): void {

        if (map) {
            this.updateListItem(map.getValues(), args, checkDestroyed);
        }
    }


    /**
    * 调用最后更新
    * @param map 
    * @param args 
    * @param checkDestroyed 
    */
    public static lateUpdateMapItem<K, V>(
        map: HashMap<K, V>,
        args?: any,
        checkDestroyed = true
    ): void {

        if (map) {
            this.lateUpdateListItem(map.getValues(), args, checkDestroyed);
        }
    }


    /**
     * 调用destroy
     * @param map 
     */
    public static destroyMapItem<K, V>(
        map: HashMap<K, V>
    ): void {

        if (!map) {
            return;
        }

        const vs = map.getValues();
        for (let i = vs.length - 1; i >= 0; i--) {
            (vs[i] as any).destroy();
        }
        map.clear();
    }


    /**
    * 删除已释放元素
    * @param map 
    * @returns 
    */
    public static clearMapDestroyedItem<K, V>(
        map: HashMap<K, V>
    ): void {

        if (!map) {
            return;
        }

        const ks = map.getKeys();
        const vs = map.getValues();
        for (let i = vs.length - 1; i >= 0; i--) {
            if (!vs[i] || (vs[i] as any).destroyed) {
                map.remove(ks[i]);
            }
        }
    }


    /**
     * 调用执行
     * @param list 
     * @param checkDestroyed 
     * @returns 
     */
    public static processListItem(
        list: any[],
        checkDestroyed = true
    ): void {

        if (!list) {
            return;
        }

        if (checkDestroyed) {
            for (let i = 0, len = list.length; i < len; i++) {
                if (list[i] && !list[i].destroyed) {
                    list[i].process();
                }
            }
        }
        else {
            for (let i = 0, len = list.length; i < len; i++) {
                if (list[i]) {
                    list[i].process();
                }
            }
        }
    }


    /**
     * 调用更新
     * @param list 
     * @param args 
     * @param checkDestroyed 
     * @returns 
     */
    public static updateListItem(
        list: any[],
        args: any,
        checkDestroyed = true
    ): void {

        if (!list) {
            return;
        }

        if (checkDestroyed) {
            for (let i = 0, len = list.length; i < len; i++) {
                if (list[i] && !list[i].destroyed) {
                    list[i].update(args);
                }
            }
        }
        else {
            for (let i = 0, len = list.length; i < len; i++) {
                if (list[i]) {
                    list[i].update(args);
                }
            }
        }
    }


    /**
     * 最后执行
     * @param list 
     * @param args 
     * @param checkDestroyed 
     * @returns 
     */
    public static lateUpdateListItem(
        list: any[],
        args?: any,
        checkDestroyed = true
    ): void {

        if (!list) {
            return;
        }

        if (checkDestroyed) {
            for (let i = 0, len = list.length; i < len; i++) {
                if (list[i] && !list[i].destroyed) {
                    list[i].lateUpdate(args);
                }
            }
        }
        else {
            for (let i = 0, len = list.length; i < len; i++) {
                if (list[i]) {
                    list[i].lateUpdate(args);
                }
            }
        }
    }


    /**
     * 调用destroy
     * @param list 
     */
    public static destroyListItem(
        list: any[]
    ): void {

        if (!list) {
            return;
        }

        for (let i = list.length - 1; i >= 0; i--) {
            list[i] && list[i].destroy();
        }
        list.length = 0;
    }


    /**
    * 删除已释放元素
    * @param list 
    * @returns 
    */
    public static clearListDestroyedItem(
        list: any[]
    ): void {

        if (!list) {
            return;
        }

        for (let i = list.length - 1; i >= 0; i--) {
            if (!list[i] || (list[i] as any).destroyed) {
                list.splice(i, 1);
            }
        }
    }

    //随机参数
    private static readonly random9301 = new Decimal(9301);
    private static readonly random49297 = new Decimal(49297);
    private static readonly random233280 = new Decimal(233280);

    /**
     * 随机值
     * @returns 0-1
     */
    public static random(): Decimal {
        // this.randomSeed = (this.randomSeed * 9301 + 49297) % 233280;
        // return Math.floor(this.randomSeed / (233280.0) * seed);
        let seed = Battle.INS.randomSeed;
        seed = seed.mul(this.random9301).add(this.random49297).mod(this.random233280);
        Battle.INS.randomSeed = seed;
        seed = seed.div(this.random233280);
        return seed;
    }
}