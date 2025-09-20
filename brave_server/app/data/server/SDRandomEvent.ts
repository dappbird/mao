import { Application, getLogger } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { SortUtils } from "../../api/math/SortUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { E_BattleReportType } from "../defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { E_MissionType } from "../defs/mission/E_MissionType";
import { E_PlayerIncID } from "../defs/player/E_PlayerIncID";
import { E_RandomEventGlobal } from "../defs/random_event/E_RandomEventGlobal";
import { E_RandomEventStatus } from "../defs/random_event/E_RandomEventStatus";
import { E_RandomEventType } from "../defs/random_event/E_RandomEventType";
import { E_BattleAttr } from "../defs/server_fight/E_BattleAttr";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { E_ShopId } from "../defs/shop/E_ShopId";
import { CDMission } from "../excel/CDMission";
import { CDMissionRandom } from "../excel/CDMissionRandom";
import { CDRandomEvent } from "../excel/CDRandomEvent";
import { CDRandomEventGlobal } from "../excel/CDRandomEventGlobal";
import { CDStage } from "../excel/CDStage";
import { CEDrop } from "../excel_extend/CEDrop";
import { CEStage } from "../excel_extend/CEStage";
import { BattleReport } from "../struct/BattleReport";
import { Player } from "../struct/Player";
import { E_RandomEvent, RandomEvent } from "../struct/RandomEvent";
import { RandomEventItem } from "../struct/RandomEventItem";
import { SDBattle } from "./SDBattle";
import { SDDrop } from "./SDDrop";
import { SDMission } from "./SDMission";
import { SDPlayer } from "./SDPlayer";


/**
 * 数据-随机事件
 */
export abstract class SDRandomEvent {



    /**
     * 获取指定类型的事件组
     * @param player 
     * @param eventType 
     * @param outs 
     * @returns 
     */
    public static getEventListByType(
        player: Player,
        eventType: E_RandomEventType,
        outs: RandomEventItem[] = []
    ): RandomEventItem[] {

        const vs = player.randomEvent.getEventValues();

        for (let i = 0, len = vs.length; i < len; i++) {
            const event = vs[i];
            if (event.status === E_RandomEventStatus.Active && event.randomEventType === eventType) {
                outs.push(event);
            }
        }

        return outs;
    }



    /**
     * 随机商城是否开启
     * @param player 
     * @param shopId 
     * @returns 
     */
    public static isRandomEventShopOpen(
        player: Player,
        shopId: E_ShopId
    ): boolean {

        const shopEventType = this.getShopTypeIdTrans(shopId);

        if (shopEventType !== E_RandomEventType.None) {
            const list = player.randomEvent.getEventValues();
            for (let i = list.length - 1; i >= 0; i--) {
                const event = list[i];
                if (event.status === E_RandomEventStatus.Active && event.randomEventType === shopEventType) {
                    return true;
                }
            }
            return false;
        }

        return true;
    }


    /**
     * 获取商城类型转换
     * @param id 
     * @returns 
     */
    private static getShopTypeIdTrans(id: E_ShopId): E_RandomEventType {
        switch (id) {
            case E_ShopId.Mystery: return E_RandomEventType.MysticalShop;
        }
        return E_RandomEventType.None;
    }


    /**
     * 强制刷新时间
     * @param time 
     */
    public static getSystemResetTime(time: number): number {
        let t = TimerUtils.getDayZeroTime(time);
        t += E_TimeConfig.Hour * 5;
        return t;
    }


    /**
     * 配置在主页上的位置
     * @param re 
     * @param configId 
     * @returns 位置
     */
    public static getConfigPosInMainPage(
        re: RandomEvent,
        configId: number
    ): number {

        let event = re.getEvent(re.pos1EventId);
        if (event && event.configId === configId) {
            return 1;
        }
        event = re.getEvent(re.pos2EventId);
        if (event && event.configId === configId) {
            return 2;
        }
        event = re.getEvent(re.pos3EventId);
        if (event && event.configId === configId) {
            return 3;
        }
        return -1;
    }


    /**
     * 事件在主页上的位置
     * @param re 
     * @param eventId 
     * @returns 
     */
    public static getEventPosInMainPage(
        re: RandomEvent,
        eventId: number
    ): number {
        if (eventId === re.pos1EventId) {
            return 1;
        }
        if (eventId === re.pos2EventId) {
            return 2;
        }
        if (eventId === re.pos3EventId) {
            return 3;
        }
        return -1;
    }

    //client-export-end (客户端以下代码不导出)



    /**快速刷新自增间隔 */
    public static QUICK_AUTO_ADD_DURATION = 0;
    /**快速刷新间隔 */
    public static QUICK_REFRESH_DURATION = 0;
    /**慢速刷新间隔 */
    public static SLOW_REFRESH_DURATION = 0;
    /**激活事件的返回信息 */
    public static activeEventInfo: any = null;


    /**初始化 */
    public static init(): void {
        this.QUICK_AUTO_ADD_DURATION = E_TimeConfig.Second * CDRandomEventGlobal.getData(E_RandomEventGlobal.Duration).value;
        this.QUICK_REFRESH_DURATION = E_TimeConfig.Second * CDRandomEventGlobal.getData(E_RandomEventGlobal.QuickRefreshTime).value;
        this.SLOW_REFRESH_DURATION = E_TimeConfig.Second * CDRandomEventGlobal.getData(E_RandomEventGlobal.SlowRefreshTime).value;
    }


    /**
     * 获取所有buff id
     * @param re 
     */
    public static getBuffEventConfigIDList(re: RandomEvent): number[] {
        const list = re.getEventValues();
        let selList: number[] = null;

        for (let i = list.length - 1; i >= 0; i--) {
            const event = list[i];
            if (event.status !== E_RandomEventStatus.Active) {
                continue;
            }
            const config = CDRandomEvent.getData(event.configId);
            if (!config || config.eventType !== E_RandomEventType.BattleBuff) {
                continue;
            }
            if (!selList) {
                selList = [];
            }
            selList.push(config.id);
        }

        return selList;
    }


    /**
     * 刷新主页所有事件
     * @param player 
     * @param nowTime
     */
    public static refreshAllPosEvent(
        player: Player,
        nowTime: number
    ): void {

        const re = player.randomEvent;

        //旧的失效
        for (let i = E_RandomEvent.POS_1_EVENT_ID; i <= E_RandomEvent.POS_3_EVENT_ID; i++) {
            const eid: number = re.getV(i);
            if (eid > 0) {
                const event = re.getEvent(eid);
                if (event) {
                    this.processEventNative(player, event, nowTime, false);
                }
            }
        }

        //随机3个事件
        const list = this.getActiveEventList(player, 3, true, false);
        for (let i = 0, len = list.length; i < 3; i++) {
            const event = this.createNewEvent(player, i < len ? list[i] : null, null);
            re.setV(i + E_RandomEvent.POS_1_EVENT_ID, event.eventId);
        }

        this.processEvents(player, nowTime);
    }


    /**
     * 激活事件
     * @param player 
     * @param eventId 
     * @param nowTime
     * @returns  0-成功， 1-找不到，2-倒计时中，3-锁定中，4-已激活
     */
    public static setEventActive(
        player: Player,
        eventId: number,
        nowTime: number
    ): number {

        const re = player.randomEvent;
        const event = re.getEvent(eventId);
        if (!event) {
            return 1;
        }
        if (event.status === E_RandomEventStatus.Refresh) {
            return 2;
        }
        if (event.status === E_RandomEventStatus.Lock) {
            return 3;
        }
        if (event.status === E_RandomEventStatus.Active) {
            return 4;
        }

        const pos = this.getEventPosInMainPage(re, eventId);

        //激活
        {
            const config = CDRandomEvent.getData(event.configId);
            let duration = E_TimeConfig.Second * config.time;
            if (duration === 0) {
                switch (config.eventType) {
                    case E_RandomEventType.Stage:
                        duration = E_TimeConfig.Minute * 5;     //不配置时间的，默认5分钟
                        break;

                    default:
                        duration = E_TimeConfig.Second * 15; // E_TimeConfig.Minute * 1;     //不配置时间的
                        break;
                }
            }
            else if (duration < 0) {
                //无限
                duration = E_TimeConfig.Month * 12 * 10;
            }

            if (config.dailyTimes > 0) {
                re.putDailyCount(config.id, re.getDailyCount(config.id) + 1);
            }

            //类型已存在，延长旧的
            let haveSmae = false;
            if (config.eventType === E_RandomEventType.BattleBuff
                || config.eventType === E_RandomEventType.Buff
                || config.eventType === E_RandomEventType.Game
            ) {

                const eventList = player.randomEvent.getEventValues();

                for (let i = 0, len = eventList.length; i < len; i++) {
                    const oldEvent = eventList[i];
                    if (oldEvent.status !== E_RandomEventStatus.Active) {
                        continue;
                    }
                    if (oldEvent.configId !== event.configId) {
                        continue;
                    }

                    //直接延长相同的时间
                    oldEvent.endTime += duration;

                    haveSmae = true;
                    break;
                }
            }

            if (haveSmae) {
                this.processEventNative(player, event, nowTime, false);
            }
            else {
                event.status = E_RandomEventStatus.Active;
                event.startTime = nowTime;
                event.endTime = nowTime + duration;
                this.processEventActive(player, event, nowTime, false);
            }
        }

        //事件可能马上结束，创建一个新的事件放主页
        if (pos >= 0) {
            const posEventId = re.getV(pos - 1 + E_RandomEvent.POS_1_EVENT_ID);
            if (0 === posEventId || (posEventId === eventId)) {                 //TODO 需要判断是否需要刷新
                const newEvent = this.createNewEvent(player, null, null);       //默认lock，然后在processEvents里解锁
                re.setV(pos - 1 + E_RandomEvent.POS_1_EVENT_ID, newEvent.eventId);
            }
        }

        this.processEvents(player, nowTime);
        //任务统计
        SDMission.addSaveEventCount(player, E_MissionEventType.ClickRandomEvent, 1);

        return 0;
    }


    /**
     * 处理事件生效
     * @param player 
     * @param event 
     * @param nowTime 
     * @param needProcessEvent
     */
    private static processEventActive(
        player: Player,
        event: RandomEventItem,
        nowTime: number,
        needProcessEvent: boolean
    ): void {

        const re = player.randomEvent;
        const config = CDRandomEvent.getData(event.configId);

        this.activeEventInfo = null;

        switch (config.eventType) {
            case E_RandomEventType.BattleBuff:
                // 客户端处理
                break;

            case E_RandomEventType.Drop:
                {
                    const dropList = CEDrop.getDropConfigListByGroupId(player, config.param_1, 1);
                    if (dropList) {
                        const drop = SDDrop.create();
                        SDDrop.processDrop(player, dropList, drop);
                        const dropInfo = SDDrop.giveDropToPlayer(player, drop);
                        this.activeEventInfo = [config.eventType, dropInfo];
                    }
                    this.processEventNative(player, event, nowTime, false);
                }
                break;

            case E_RandomEventType.RefreshRandomEvent:
                this.refreshAllPosEvent(player, nowTime);
                break;


            case E_RandomEventType.MysticalShop:
                //客户端处理
                break;

            case E_RandomEventType.BuyShop:
                //客户端处理
                break;

            case E_RandomEventType.Stage:
                {
                    //直接顶替旧的
                    const stage = re.stageInfo;
                    if (stage.eventId > 0) {
                        this.processEventNative(player, stage.eventId, nowTime, false);
                    }
                    //新产生
                    stage.eventId = event.eventId;
                    stage.stageId = config.param_1;
                    stage.killed = 0;

                    this.activeEventInfo = [config.eventType, event.eventId];
                }
                break;


            case E_RandomEventType.Game:
                //客户端处理
                break;

            case E_RandomEventType.Buff:
                //TODO 
                break;

            case E_RandomEventType.Task:
                {
                    const playerLevel = player.playerInfo.level;
                    const vs = CDMissionRandom.datas.getValues();
                    let sel = vs[0];

                    for (let i = vs.length - 1; i >= 0; i--) {
                        if (playerLevel >= vs[i].level) {
                            sel = vs[i];
                            break;
                        }
                    }

                    const list = sel.missionId;
                    if (list.length > 0) {
                        const idx = MathUtils.random(0, list.length - 1);
                        event.randomMissionConfigId = list[idx];
                    }
                }
                break;

            case E_RandomEventType.ReleaseSKill:
                //客户端处理
                break;

            default:
                getLogger('game').error('unknown random event in active type = ' + config.eventType + ', id = ' + config.id);
                break;
        }

        if (needProcessEvent) {
            this.processEvents(player, nowTime);
        }
    }


    /**
     * 处理事件失效
     * @param player 
     * @param eventOrEventId 
     * @param nowTime
     * @param needProcessEvent
    */
    public static processEventNative(
        player: Player,
        eventOrEventId: RandomEventItem | number,
        nowTime: number,
        needProcessEvent: boolean
    ): void {

        const re = player.randomEvent;

        let event: RandomEventItem = null;
        if (eventOrEventId instanceof RandomEventItem) {
            event = eventOrEventId;
        }
        else {
            event = re.getEvent(eventOrEventId);
        }
        if (!event) {
            return;
        }

        const eventId = event.eventId;
        const configId = event.configId;

        re.removeEvent(event.eventId);
        event.destroy();

        //在主页面上的，置空
        const pos = this.getEventPosInMainPage(re, eventId);
        if (pos >= 0) {
            re.setV(E_RandomEvent.POS_1_EVENT_ID + pos - 1, 0);
        }

        const config = CDRandomEvent.getData(configId);
        if (config) {   //事件在刷新倒计时的，会没有配置信息
            switch (config.eventType) {
                case E_RandomEventType.Stage:
                    if (re.stageInfo.eventId === eventId) {
                        re.stageInfo.resetProperty();
                    }
                    break;

                case E_RandomEventType.RefreshRandomEvent:
                    if (re.randomMission.eventId === eventId) {
                        SDMission.clearTaskDataByType(player, E_MissionType.RandomEvent, nowTime);
                    }
                    break;

                case E_RandomEventType.Task:
                    {
                        if (eventId === player.randomEvent.randomMission.eventId) {
                            re.randomMission.resetProperty();
                        }
                    }
                    break;

                default:
                    break;
            }
        }

        if (needProcessEvent) {
            this.processEvents(player, nowTime);
        }
    }


    /**
     * 更新刷新时间
     * @param re 
     * @param now 
     */
    private static updateCheckTime(re: RandomEvent, now = ITimer.getServerTime()): void {
        let nextCheckTime = this.getNextCheckTimeServer(re, now, false);
        if (nextCheckTime <= 0) {
            nextCheckTime = now + E_TimeConfig.Second * 3;
        }
        re.nextCheckTime = nextCheckTime;
    }


    /**
    * 使用刷新
    * @param re 
    * @param doit 
    * @returns 0-失败，1-快刷，2-慢刷
    */
    private static useRefreshCard(re: RandomEvent, doit: boolean): number {
        //先使用快速刷新
        if (re.quickRefreshCount > 0) {
            if (doit) {
                const quickMaxv = CDRandomEventGlobal.getData(E_RandomEventGlobal.QuickRefreshMax).value;
                if (re.quickRefreshCount >= quickMaxv) {
                    re.quickAutoAddTime = ITimer.getServerTime();
                }
                re.quickRefreshCount--;
            }
            return 1;
        }

        //后使用慢刷
        if (re.slowRefreshCount > 0) {
            if (doit) {
                re.slowRefreshCount--;
            }
            return 2;
        }

        return 0;
    }


    /**
     * 创建新事件
     * @param player 
     * @param re 
     * @param config 
     * @param event 
     * @returns 
     */
    private static createNewEvent(
        player: Player,
        config: CDRandomEvent,
        event: RandomEventItem
    ): RandomEventItem {

        const re = player.randomEvent;

        if (!event) {
            event = RandomEventItem.create();
            event.eventId = SDPlayer.getUniqueIndex(player, E_PlayerIncID.RandomEvent);
            re.putEvent(event.eventId, event);
        }

        if (config) {
            event.status = E_RandomEventStatus.Ready;
            event.configId = config.id;
            event.randomEventType = config.eventType;

            //任务类接到的时候就清空数据
            if (event.randomEventType === E_RandomEventType.Task) {
                re.randomMission.resetProperty();
            }
        }
        else {
            event.status = E_RandomEventStatus.Lock;
        }

        return event;
    }


    /**
     * 设置到刷新状态
     * @param event 
     * @param time 
     * @param cardType 
     */
    private static setEventToRefresh(event: RandomEventItem, time: number, cardType: number): void {
        event.status = E_RandomEventStatus.Refresh;
        event.refreshTime = time + (cardType === 1 ? this.QUICK_REFRESH_DURATION : this.SLOW_REFRESH_DURATION);
    }


    /**
     * 处理事件
     * @param player 
     * @param nowTime 
     */
    public static processEvents(
        player: Player,
        nowTime: number
    ): void {

        const re = player.randomEvent;
        const quickRefreshMax = CDRandomEventGlobal.getData(E_RandomEventGlobal.QuickRefreshMax).value;
        const eventList = re.getEventValues();

        let lastCheckTime = re.lastCheckTime;
        let nextCheckTime = this.getNextCheckTimeServer(re, nowTime, true);

        while (nextCheckTime > 0 && nowTime >= nextCheckTime) {

            const curTime = nextCheckTime;

            //主页上没有事件，补充
            {
                for (let pos = E_RandomEvent.POS_1_EVENT_ID; pos <= E_RandomEvent.POS_3_EVENT_ID; pos++) {
                    const id: number = re.getV(pos);
                    if (id > 0) {
                        continue;
                    }

                    const config = this.getRandomConfig(player);
                    if (!config) {
                        break;
                    }

                    const cardType = this.useRefreshCard(re, true);
                    if (0 === cardType) {
                        continue;
                    }

                    const newEvent = this.createNewEvent(player, config, null);
                    if (!newEvent) {
                        continue;
                    }

                    re.setV(pos, newEvent.eventId);
                }
            }

            //隔天清除
            const nextDay = TimerUtils.getDayZeroTime(lastCheckTime) + E_TimeConfig.Day;
            if (curTime >= nextDay) {
                re.clearDailyCountMap();
            }

            //卡数量刷新
            const refreshCardResetTime = this.getSystemResetTime(lastCheckTime);
            let quickRefresh = re.quickRefreshCount;

            if (lastCheckTime < refreshCardResetTime && curTime === refreshCardResetTime) {
                //低速刷新
                const slowRefreshInit = CDRandomEventGlobal.getData(E_RandomEventGlobal.SlowRefreshInit).value;
                re.slowRefreshCount = slowRefreshInit;

                //高速刷新
                if (quickRefresh < quickRefreshMax) {
                    const quickRefreshInit = CDRandomEventGlobal.getData(E_RandomEventGlobal.QuickRefreshInit).value;
                    const addCount = Math.floor((refreshCardResetTime - re.quickAutoAddTime) / this.QUICK_AUTO_ADD_DURATION);
                    const newv = MathUtils.clamp(quickRefresh + addCount, quickRefreshInit, quickRefreshMax);
                    if (quickRefresh < newv) {
                        quickRefresh = newv;
                        re.quickRefreshCount = quickRefresh;
                        re.quickAutoAddTime = refreshCardResetTime;
                    }
                }
            }
            else {
                //根据时间自增
                if (quickRefresh < quickRefreshMax) {
                    const addCount = Math.floor((curTime - re.quickAutoAddTime) / this.QUICK_AUTO_ADD_DURATION);
                    const newv = MathUtils.clamp(quickRefresh + addCount, 0, quickRefreshMax);
                    if (quickRefresh < newv) {
                        quickRefresh = newv;
                        re.quickRefreshCount = quickRefresh;
                        if (quickRefresh < quickRefreshMax) {
                            re.quickAutoAddTime = re.quickAutoAddTime + addCount * this.QUICK_AUTO_ADD_DURATION;
                        }
                    }
                }
                if (quickRefresh >= quickRefreshMax) {
                    re.quickAutoAddTime = curTime;
                }
            }

            //事件刷新
            {
                for (let i = eventList.length - 1; i >= 0; i--) {
                    const event = eventList[i];
                    switch (event.status) {
                        case E_RandomEventStatus.Active:
                            if (curTime >= event.endTime) {
                                this.processEventNative(player, event, nowTime, false);
                            }
                            break;

                        case E_RandomEventStatus.Refresh:
                            if (curTime >= event.refreshTime) {
                                const config = this.getRandomConfig(player);
                                this.createNewEvent(player, config, event);
                            }
                            break;

                        case E_RandomEventStatus.Lock:
                            {
                                let cardType = this.useRefreshCard(re, false);
                                if (cardType > 0) {
                                    const config = this.getRandomConfig(player);
                                    if (config) {  //没有办法随机到事件的时候不刷新
                                        cardType = this.useRefreshCard(re, true);
                                        if (cardType > 0) {
                                            this.setEventToRefresh(event, curTime, cardType);
                                        }
                                    }
                                }
                            }
                            break;

                        default:
                            break;
                    }
                }
            }

            //进入下一次循环
            {
                lastCheckTime = curTime;
                re.lastCheckTime = lastCheckTime;
                nextCheckTime = this.getNextCheckTimeServer(re, nowTime, false);
            }
        }

        //存入变量
        re.lastCheckTime = lastCheckTime;
        this.updateCheckTime(re, nowTime);
    }


    /**
     * 获取下一次需要检测的时间，-1表示无限
     * @param re 
     * @param now 
     * @param inProcess 
     * @returns 
     */
    public static getNextCheckTimeServer(
        re: RandomEvent,
        now: number,
        inProcess: boolean
    ): number {
        //刷新时间
        const lastCheckTime = re.lastCheckTime;
        let nextCheckTime = -1;
        const updateTime = (time: number) => {
            if (time > lastCheckTime) {
                if (nextCheckTime < 0 || nextCheckTime > time) {
                    nextCheckTime = time;
                }
            }
        };

        //隔天重置每个事件的刷新次数
        {
            const nextDay = TimerUtils.getDayZeroTime(lastCheckTime) + E_TimeConfig.Day;
            updateTime(nextDay);
        }

        //刷新次数重置
        {
            const quickMax = CDRandomEventGlobal.getData(E_RandomEventGlobal.QuickRefreshMax).value;
            let needCheckReset = false;

            //高速刷新自增
            if (re.quickRefreshCount < quickMax) {
                needCheckReset = true;
                const nextAddTime = re.quickAutoAddTime + this.QUICK_AUTO_ADD_DURATION;
                if (nextAddTime <= lastCheckTime) {
                    updateTime(lastCheckTime + 1);
                }
                else {
                    updateTime(nextAddTime);
                }
            }

            //低速重置
            if (!needCheckReset) {
                const slowMax = CDRandomEventGlobal.getData(E_RandomEventGlobal.SlowRefreshInit).value;
                if (re.slowRefreshCount < slowMax) {
                    needCheckReset = true;
                }
            }

            //5点刷新
            if (needCheckReset) {
                const systemResetTime = this.getSystemResetTime(lastCheckTime);
                if (systemResetTime > lastCheckTime) {
                    updateTime(systemResetTime);
                }
                else {
                    updateTime(systemResetTime + E_TimeConfig.Day);
                }
            }
        }

        //事件
        {
            //当前没有主页事件
            for (let pos = E_RandomEvent.POS_1_EVENT_ID; pos <= E_RandomEvent.POS_3_EVENT_ID; pos++) {
                const eventID: number = re.getV(pos);
                if (0 === eventID) {
                    if (inProcess) {
                        updateTime(now);
                    }
                    else {
                        updateTime(now + E_TimeConfig.Second * 3);
                    }
                    break;
                }
            }

            //当前事件，状态变更
            const eventList = re.getEventValues();
            for (let i = 0, len = eventList.length; i < len; i++) {
                const event = eventList[i];
                let checkTime = 0;

                if (E_RandomEventStatus.Active === event.status) {
                    checkTime = event.endTime;         //到期时间
                }
                else if (E_RandomEventStatus.Refresh === event.status) {
                    checkTime = event.refreshTime;     //刷新时间
                }
                else if (E_RandomEventStatus.Lock === event.status) {
                    if (re.quickRefreshCount > 0 || re.slowRefreshCount > 0) {
                        checkTime = now;
                    }
                }

                updateTime(checkTime);
            }
        }

        if (lastCheckTime === nextCheckTime) {
            nextCheckTime++;
        }

        //返回下次检测的时间
        return nextCheckTime;
    }


    /**
     * 获取所有满足条件的随机事件，顺序已打乱
     * @param player 
     * @param count 
     * @param checkPos 
     * @param notEmpty 
     * @returns 
     */
    private static getActiveEventList(
        player: Player,
        count: number,
        checkPos: boolean,
        notEmpty: boolean
    ): CDRandomEvent[] {

        const list: CDRandomEvent[] = [];

        const re = player.randomEvent;
        const vs = CDRandomEvent.datas.getValues();

        const stageId = player.battleStage.battleStageId;
        const level = player.playerInfo.level;
        const missionEvent = this.getEventListByType(player, E_RandomEventType.Task, []);

        let weight = 0;

        for (let i = 0, len = vs.length; i < len; i++) {
            const eventConfig = vs[i];
            //关卡
            if (eventConfig.unlockStage > stageId) {
                continue;
            }

            //等级
            const unlock = eventConfig.unlockLevel;
            if (unlock.length === 1 && level < unlock[0]) {
                continue;
            }
            if (unlock.length === 2
                && (level < unlock[0] || level > unlock[1])) {
                continue;
            }

            //每日次数
            if (eventConfig.dailyTimes > 0
                && re.getDailyCount(eventConfig.id) >= eventConfig.dailyTimes) {
                continue;
            }

            //随机任务只能一个
            if (eventConfig.eventType === E_RandomEventType.Task
                && missionEvent.length > 0) {
                continue;
            }

            list.push(eventConfig);
            weight += eventConfig.weight || 1;
        }

        const selList = [];

        //选中后要看是否符合要求
        const sel = (idx: number) => {
            if (checkPos) {
                let checked = false;
                for (let i = 0, len = list.length; i < len; i++) {
                    const j = (i + idx) % len;
                    if (this.getConfigPosInMainPage(re, list[j].id) < 0) {
                        idx = j;
                        checked = true;
                        break;
                    }
                }
                if (!checked) {
                    return;
                }
            }
            const config = list[idx];
            weight -= config.weight || 1;
            selList.push(config);
            list.splice(idx, 1);
        };

        //按权重
        for (let i = 0; i < count; i++) {
            const r = MathUtils.random(0, weight);
            if (r < weight / 2) {
                let v = 0;
                for (let j = 0, len = list.length; j < len; j++) {
                    v += list[j].weight || 1;
                    if (v >= r) {
                        sel(j);
                        break;
                    }
                }
            }
            else {
                let v = weight;
                for (let j = list.length - 1; j >= 0; j--) {
                    v -= list[j].weight || 1;
                    if (v <= r) {
                        sel(j);
                        break;
                    }
                }
            }
        }

        //不能为空
        if (notEmpty
            && selList.length < count
            && list.length > 0) {
            SortUtils.shuffle(list);
            for (let i = 0; i < list.length && selList.length < count; i++) {
                selList.push(list[i]);
            }
        }

        return selList;
    }


    /**
     * 随机获取个事件
     * @param player 
     * @returns 
     */
    private static getRandomConfig(player: Player): CDRandomEvent {
        const list = this.getActiveEventList(player, 1, true, true);
        const config = (list && list.length > 0) ? list[0] : null;
        return config;
    }


    /**
     * 新建用户
     * @param player 
     */
    public static createInit(player: Player): void {
        const nowTime = player.playerInfo.createTime;
        const re = player.randomEvent;

        re.quickRefreshCount = CDRandomEventGlobal.getData(E_RandomEventGlobal.QuickRefreshInit).value;
        re.slowRefreshCount = CDRandomEventGlobal.getData(E_RandomEventGlobal.SlowRefreshInit).value;
        re.lastCheckTime = nowTime;
        re.quickAutoAddTime = nowTime;

        //随机3个事件
        const list = this.getActiveEventList(player, 3, false, false);
        for (let i = 0, len = list.length; i < 3; i++) {
            const event = this.createNewEvent(player, i < len ? list[i] : null, null);
            re.setV(i + E_RandomEvent.POS_1_EVENT_ID, event.eventId);
        }

        //设置下次检查时间
        this.processEvents(player, nowTime);
    }


    /**
     * 登录
     * @param app 
     * @param player 
     */
    public static processLogin(app: Application, player: Player): void {
        //登录先更新
        this.processEvents(player, player.playerInfo.loginTime);
    }


    /**
     * 接收随机任务
     * @param player 
     * @param event 
     */
    public static recvRandomMission(
        player: Player,
        event: RandomEventItem,
        nowTime: number
    ): void {
        const re = player.randomEvent;
        if (re.randomMission.eventId !== 0) {
            const oldEvent = re.getEvent(re.randomMission.eventId);
            if (oldEvent) {
                this.processEventNative(player, oldEvent, nowTime, true);
            }
        }
        SDMission.clearTaskDataByType(player, E_MissionType.RandomEvent, nowTime);
        re.randomMission.eventId = event.eventId;
        re.randomMission.startTime = nowTime;
    }


    /**
    * 拒绝随机任务
    * @param player 
    * @param event 
    */
    public static rejectRandomMission(
        player: Player,
        event: RandomEventItem,
        nowTime: number
    ): void {
        this.processEventNative(player, event, nowTime, true);
    }



    /**
     * 检测随机任务完毕
     * @param player 
     * @param config 
     * @param nowTime 
     * @returns 
     */
    public static checkRandomMisssionComplete(
        player: Player,
        config: CDMission,
        nowTime: number
    ): void {

        if (player.randomEvent.randomMission.eventId === 0) {
            return;
        }

        const event = player.randomEvent.getEvent(player.randomEvent.randomMission.eventId);
        if (!event || event.randomMissionConfigId !== config.id) {
            return;
        }

        this.processEventNative(player, event, nowTime, true);
    }


    /**
    * 获取战报
    * @param player 
    * @param reportType 
    * @returns 
    */
    public static battleReport(
        player: Player,
        reportType: E_BattleReportType,
        nowTime: number
    ) {

        const stageInfo = player.randomEvent.stageInfo;
        const report = SDBattle.commonStage(player, reportType, stageInfo.stageId, stageInfo.killed);

        if (!(report instanceof BattleReport)) {
            this.processEventNative(player, stageInfo.eventId, nowTime, true);
            return report;
        }

        report.info.randomEventId = stageInfo.eventId;

        return report;
    }


    /**
     * 战斗校验
     * @param player 
     * @param battleAttrs 
     * @param report 
     * @returns 
     */
    public static battleVerify(
        player: Player,
        battleAttrs: number[],
        report: BattleReport,
        nowTime: number
    ) {

        //防止用特殊BUFF一直不主动刷新
        this.processEvents(player, nowTime);

        const info = report.info;
        const stageId = info.stageId;
        const isBoss = info.isBoss;
        const stageConfig = CDStage.getData(stageId);
        const needKillMonsterNum = SDBattle.getStageMonsterNum(player, stageConfig);

        //战斗失败
        const win = battleAttrs[E_BattleAttr.WinCamp] === E_Camp.Left;
        if (!win) {
            this.processEventNative(player, info.randomEventId, nowTime, true);
            //返回
            return {
                c: 0
            };
        }

        const reportType = battleAttrs[E_BattleAttr.REPORT_TYPE];

        //掉落奖励
        const dropInfo = SDDrop.givePlayerDefaultDrop(player, isBoss ? stageConfig.bossReward : stageConfig.monsterReward);

        //状态变化
        if (isBoss) {
            const nextConfig = CEStage.getNextStage(stageId);
            const ok = SDBattle.canEnterNextStage(player, reportType, nextConfig);

            player.randomEvent.stageInfo.killed = 0;

            if (ok) {
                player.randomEvent.stageInfo.stageId = nextConfig.id;
            }
            else {
                this.processEventNative(player, info.randomEventId, nowTime, true);
            }
        }
        else {
            const num = MathUtils.clamp(player.randomEvent.stageInfo.killed + 1, 0, needKillMonsterNum);
            player.randomEvent.stageInfo.killed = num;
        }

        return dropInfo;
    }
}