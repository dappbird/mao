import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { ITimer } from "./ITimer";



/**时间工具 */
export abstract class TimerUtils {

    /**计算时间临时借用对象 */
    private static readonly DATE_TMP = new Date();
    /**时区时间偏移 */
    private static readonly ZONE_OFFSET = E_TimeConfig.Minute * (-480); //默认服务器以第8时区为准 new Date().getTimezoneOffset()



    /**
     * 触发日更新
     * @param triggerTime 触发时间点
     * @param startTime 当前数据开始时间
     * @param nowTime 当前时间
     */
    public static isDailyTrigger(
        triggerTime: number,
        startTime: number,
        nowTime = ITimer.getServerTime()
    ): boolean {
        const zero = this.getDayZeroTime(startTime);
        let splitTime = zero + triggerTime;
        if (startTime >= splitTime) {
            splitTime += E_TimeConfig.Day;
        }
        if (nowTime >= splitTime) {
            return true;
        }
        return false;
    }


    /**
     * 触发周更新
     * @param triggerTime 触发时间点
     * @param startTime 当前数据开始时间
     * @param createTime 服务器开服时间
     * @param nowTime 当前时间
     * @returns 
     */
    public static isWeeklyTrigger(
        triggerTime: number,
        startTime: number,
        createTime: number,
        nowTime = ITimer.getServerTime()
    ): boolean {
        const v = this.isInSameDuraction(E_TimeConfig.Week, triggerTime, startTime, createTime, nowTime);
        return !v;
    }


    /**
    * 触发月更新
    * @param triggerTime 触发时间点
    * @param startTime 当前数据开始时间
    * @param createTime 服务器开服时间
    * @param nowTime 当前时间
    * @returns 
    */
    public static isMonthlyTrigger(
        triggerTime: number,
        startTime: number,
        createTime: number,
        nowTime = ITimer.getServerTime()
    ): boolean {
        const v = this.isInSameDuraction(E_TimeConfig.Month, triggerTime, startTime, createTime, nowTime);
        return !v;
    }


    /**
     * 是否在同一周期内
     * @param duraction 
     * @param triggerTime 
     * @param startTime 
     * @param createTime 
     * @param nowTime 
     * @returns 
     */
    public static isInSameDuraction(
        duraction: number,
        triggerTime: number,
        startTime: number,
        createTime: number,
        nowTime = ITimer.getServerTime()
    ): boolean {
        const zeroTime = TimerUtils.getDayZeroTime(createTime) + duraction + triggerTime;
        if (startTime < zeroTime) {
            if (nowTime >= zeroTime) {
                return false;
            }
        }
        else {
            const startIndex = Math.floor((startTime - zeroTime) / duraction);
            const currIndex = Math.floor((nowTime - zeroTime) / duraction);
            if (startIndex !== currIndex) {
                return false;
            }
        }
        return true;
    }


    /**
     * 获取时区时间当天凌晨
     * @param time 
     * @returns 
     */
    public static getDayZeroTime(time: number): number {
        let t = time - this.ZONE_OFFSET;
        t -= t % E_TimeConfig.Day;
        t += this.ZONE_OFFSET;
        return t;
    }


    /**
    * 获取指定时区时间的毫秒数
    * @param year 
    * @param month 
    * @param day 
    * @param hour 
    * @param minutes 
    * @param seconds 
    * @param timeZone 默认-8，北京时间
    * @returns 
    */
    public static getSpecialTime(
        year: number,
        month: number,
        day: number,
        hour: number,
        minutes: number,
        seconds: number,
        timeZone = -8
    ): number {

        const date = this.DATE_TMP;
        const offset = date.getTimezoneOffset();

        date.setFullYear(year);
        date.setMonth(month)
        date.setDate(day);
        date.setHours(hour);
        date.setMinutes(minutes);
        date.setSeconds(seconds);

        let time = date.getTime();

        //修复时差
        timeZone *= 60;
        if (offset !== timeZone) {
            time += (timeZone - offset) * E_TimeConfig.Minute;
        }

        return time;
    }


    /**
     * 获取星期几
     * @param time 
     * @param timeZone
     */
    public static getWeekDay(
        time = ITimer.getServerTime(),
        timeZone = -8
    ): number {

        const date = this.DATE_TMP;
        const offset = date.getTimezoneOffset();

        //计算时差
        timeZone *= 60;
        if (offset !== timeZone) {
            time += (timeZone - offset) * E_TimeConfig.Minute;
        }

        date.setTime(time);
        const weekDay = date.getDay();

        return weekDay;
    }
}