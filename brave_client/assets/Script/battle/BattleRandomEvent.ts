
import { IAsync } from "../api/event/IAsync";
import { MathUtils } from "../api/math/MathUtils";
import { HashMap } from "../api/struct/HashMap";
import { ITimer } from "../api/timer/ITimer";
import { E_BattleReportType } from "../data/defs/battle/E_BattleReportType";
import { E_RandomEventStatus } from "../data/defs/random_event/E_RandomEventStatus";
import { E_RandomEventType } from "../data/defs/random_event/E_RandomEventType";
import { CDRandomEvent } from "../data/excel/CDRandomEvent";
import { CDSkillEffect } from "../data/excel/CDSkillEffect";
import { Player } from "../data/struct/Player";
import { RandomEventItem } from "../data/struct/RandomEventItem";
import { Battle } from "./Battle";
import { BattleRecord } from "./BattleRecord";
import { BattleSkill } from "./BattleSkill";
import { BattleSkillEffect } from "./BattleSkillEffect";



/**
 * 战斗随机事件
 */
export class BattleRandomEvent {

    /**已处理的随机事件 <eventId, time> */
    public randomEvenMap: HashMap<number, number> = null;
    /**上一帧起作用的事件 */
    public lastActiveEventIdList: number[] = null;
    /**当前帧起作用的事件 */
    public curActiveEventIdList: number[] = null;

    /**测试用标记 */
    private debuged = false;

    private constructor() {
    }


    /**释放 */
    public destroy(): void {

        if (this.lastActiveEventIdList) {
            const myActor = Battle.INS.getLeftRole();
            const list = this.lastActiveEventIdList;
            for (let i = 0, len = list.length; i < len; i++) {
                BattleRecord.randomEventNative(myActor, list[i]);
            }
        }

        this.lastActiveEventIdList = null;
        this.curActiveEventIdList = null;

        this.randomEvenMap.clear();

        if (BattleRandomEvent.POOL.indexOf(this) === -1) {
            BattleRandomEvent.POOL.push(this);
        }
    }


    /**
     * 重新使用
     */
    protected reuse(): void {
        if (!this.randomEvenMap) {
            this.randomEvenMap = new HashMap<number, number>();
        }
        this.randomEvenMap.clear();
        this.lastActiveEventIdList = [];
        this.curActiveEventIdList = [];
    }


    /**
     * 更新
     * @param player 
     * @returns 
     */
    public update(
        player: Player
    ): void {

        const battle = Battle.INS;
        if (!battle) {
            return;
        }

        const rt = battle.REPORT_TYPE
        if (rt !== E_BattleReportType.MainStage
            && rt !== E_BattleReportType.RandomEvent) {
            return;
        }

        if (!this.debuged) {
            // this.releaseEventSkill(34);     //测试释放技能 by fhh
            this.debuged = true;
        }

        const eventList = player.randomEvent.getEventValues();
        const cur = this.curActiveEventIdList;
        cur.length = 0;

        for (let i = 0, len = eventList.length; i < len; i++) {
            const event = eventList[i];
            if (event.status !== E_RandomEventStatus.Active) {
                continue;
            }

            if (cur.indexOf(event.configId) === -1) {
                cur.push(event.configId);
            }

            switch (event.randomEventType) {
                default:
                    if (event.eventId > 0) {
                        console.warn('unknown battle random event. event type = ' + event.randomEventType + ', id = ' + event.eventId);
                    }
                    break;

                case E_RandomEventType.Drop:
                case E_RandomEventType.RefreshRandomEvent:
                case E_RandomEventType.MysticalShop:
                case E_RandomEventType.BuyShop:
                case E_RandomEventType.Stage:
                case E_RandomEventType.Game:
                case E_RandomEventType.Buff:
                case E_RandomEventType.Task:
                    {
                        //
                    }
                    break;

                case E_RandomEventType.BattleBuff:
                    {
                        const st = this.randomEvenMap.get(event.eventId);
                        if (st === null) {
                            this.addEffect(player, event);
                            this.randomEvenMap.put(event.eventId, battle.passTime);
                        }
                    }
                    break;

                case E_RandomEventType.ReleaseSKill:
                    {
                        const st = this.randomEvenMap.get(event.eventId);
                        if (st === null) {
                            this.releaseSkill(player, event);
                            this.randomEvenMap.put(event.eventId, battle.passTime);
                        }
                    }
                    break;
            }
        }

        //对比
        {
            const last = this.lastActiveEventIdList;
            const rs = MathUtils.intersectSortedArray(last, cur, null, null, null, true);
            const myActor = Battle.INS.getLeftRole();

            //失效
            {
                const list = rs[1];
                for (let i = 0, len = list.length; i < len; i++) {
                    BattleRecord.randomEventNative(myActor, list[i]);
                }
            }

            //有效
            {
                const list = rs[2];
                for (let i = 0, len = list.length; i < len; i++) {
                    BattleRecord.randomEventActive(myActor, list[i]);
                }
            }

            //互换
            this.lastActiveEventIdList = cur;
            this.curActiveEventIdList = last;
        }
    }


    /**
    * 释放技能
    * @param player 
    * @param event
    * @returns 
    */
    protected releaseSkill(
        player: Player,
        event: number | RandomEventItem
    ): void {

        event = (event instanceof RandomEventItem) ? event : player.randomEvent.getEvent(event);
        if (!event || event.configId === 0) {
            return;
        }

        this.releaseEventSkill(event.configId);
    }


    /**
     * 释放事件的技能
     * @param eventConfigId 
     * @returns 
     */
    private releaseEventSkill(eventConfigId: number): void {
        const reConfig = CDRandomEvent.getData(eventConfigId);
        if (!reConfig) {
            return;
        }

        const battle = Battle.INS;
        const selfActor = battle.getLeftRole();
        const skill = selfActor.addSkillByConfigId(reConfig.param_1, 1);   //TODO 技能等级需要确认
        if (skill) {
            skill.bReleaseOnce = true;
        }
    }


    /**
     * 添加效果
     * @param player 
     * @param event
     * @returns 
     */
    protected addEffect(
        player: Player,
        event: number | RandomEventItem
    ): void {

        event = (event instanceof RandomEventItem) ? event : player.randomEvent.getEvent(event);
        if (!event || event.configId === 0) {
            return;
        }

        const reConfig = CDRandomEvent.getData(event.configId);
        if (!reConfig) {
            return;
        }

        const battle = Battle.INS;
        const selfActor = battle.getLeftRole();
        const toSelf = 1 === reConfig.param_1;
        const recver = toSelf ? selfActor : battle.getRightRole();

        if (!selfActor || !recver) {
            return;
        }

        const skill: BattleSkill = selfActor.skillList[0];  //默认由第0个技能释放，如果不行，需要配置那边写成技能
        if (!skill) {
            return;
        }

        const effectID = reConfig.param_2;
        const effectConfig = CDSkillEffect.getData(effectID);
        if (!effectConfig) {
            return;
        }

        BattleSkillEffect.addEffect(selfActor, recver, skill, effectConfig);
    }


    //----------------------------------------------------------------------------------

    /**缓存池 */
    private static readonly POOL: BattleRandomEvent[] = [];

    /**
     * 创建随机事件
     * @returns 
     */
    public static create(): BattleRandomEvent {
        const re = this.POOL.pop() || (new BattleRandomEvent());
        re.reuse();
        return re;
    }
}