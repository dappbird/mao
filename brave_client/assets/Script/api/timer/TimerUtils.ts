import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_Date } from "./E_Date";
import { ITimer } from "./ITimer";


/**
 * 时间相关工具函数
 */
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


    /**获取时间描述 (天，时，分，秒)*/
    public static getTimeArray(time: number): number[] {
        const ms = time % 1000;
        if (ms > 500) {
            time += 1000 - ms;
        }
        else {
            time -= ms;
        }
        const secs = Math.floor(time / 1000);
        const mins = Math.floor(secs / 60);
        const hours = Math.floor(mins / 60);
        const days = Math.floor(hours / 24);
        const sec = secs % 60;
        const min = mins % 60;
        const hour = hours % 24;
        return [days, hour, min, sec];
    }


    /**
     * 获取时间描述
     * @param time 
     * @param type 0-全部，1-到时，2-到分，3-到秒, 4-时+分
     * @param align 对齐，1分6秒写成  01分06秒/01:06
     * @param zeroIgnore 0值忽略
     * @param secondFlag 秒 标记
     * @param minuteFlag 分 标记
     * @param hourFlag 时 标记
     * @param dayFlag 天 标记
     */
    public static getTimeDesc(
        time: number,
        type?: number,
        align = true,
        zeroIgnore = false,
        secondFlag = '',
        minuteFlag = ':',
        hourFlag = ':',
        dayFlag = '天'
    ): string {

        if (type === undefined || type === null) {
            type = 0;
        }
        if (time < 0) {
            time = 0;
        }

        let str = '';
        const timeList = this.getTimeArray(time);

        function getComplete(v: number, flag?: string, zeroIgnore = false) {
            if (v === 0 && zeroIgnore) {
                return '';
            }
            else {
                return ((v <= 9 && align) ? ('0' + v) : v) + flag;
            }
        }

        switch (type) {
            case 1:
                str += getComplete(timeList[1], hourFlag, zeroIgnore);
                str += getComplete(timeList[2], minuteFlag, zeroIgnore);
                str += getComplete(timeList[3], secondFlag, str.length > 0 && minuteFlag !== ':');
                return str;

            case 2:
                str += getComplete(timeList[2], minuteFlag, zeroIgnore);
                str += getComplete(timeList[3], secondFlag, str.length > 0 && minuteFlag !== ':');
                return str;

            case 3:
                str += getComplete(timeList[3], secondFlag, false);
                return str;

            case 4:
                str += getComplete(timeList[1], hourFlag, zeroIgnore);
                str += getComplete(timeList[2], minuteFlag, str.length > 0 && minuteFlag !== ':');

            default:
                str += getComplete(timeList[0], dayFlag, zeroIgnore);
                str += getComplete(timeList[1], hourFlag, zeroIgnore);
                str += getComplete(timeList[2], minuteFlag, zeroIgnore);
                str += getComplete(timeList[3], secondFlag, str.length > 0 && minuteFlag !== ':');
                return str;
        }
    }


    /**获取指定位数的数值*/
    public static getDoubleStringForTimeDate(v: number): string {
        return (v >= 0 && v <= 9) ? ('0' + v) : (v + '');
    }


    /**
     * 获取时间描述
     * @param startType 
     * @param endType 
     * @param time 
     * @param dayFlag 
     * @returns 
     */
    public static getTimeDateZoneDsc(
        startType: E_Date,
        endType?: E_Date,
        time?: number,
        dayFlag?: string
    ): string {

        const date = new Date(time);
        const timeFlag = ':'
        dayFlag = dayFlag || '-';

        let dateDsc = '';

        if (endType === undefined) {
            endType = startType;
        }

        for (let i = startType; i <= endType; i++) {
            switch (i) {
                case E_Date.Year:
                    dateDsc += date.getFullYear();
                    break;

                case E_Date.Month:
                    if (i > startType) {
                        dateDsc += dayFlag;
                    }
                    dateDsc += this.getDoubleStringForTimeDate(date.getMonth() + 1);
                    break;

                case E_Date.Day:
                    if (i > startType) {
                        dateDsc += dayFlag;
                    }
                    dateDsc += this.getDoubleStringForTimeDate(date.getDate());
                    break;

                case E_Date.Hour:
                    if (i > startType) {
                        dateDsc += ' ';
                    }
                    dateDsc += this.getDoubleStringForTimeDate(date.getHours());
                    break;

                case E_Date.Minute:
                    if (i > startType) {
                        dateDsc += timeFlag;
                    }
                    dateDsc += this.getDoubleStringForTimeDate(date.getMinutes());
                    break;

                case E_Date.Second:
                    if (i > startType) {
                        dateDsc += timeFlag;
                    }
                    dateDsc += this.getDoubleStringForTimeDate(date.getSeconds());
                    break;

                default:
                    break;
            }
        }

        return dateDsc;
    }


    /**
     * 获取时间戳 (0-全部，1-到时，2-到分，3-到秒，4-到天，5-到月，6-到年, 7-年到时，8-年到分, 9-年到天)
     * @param time 
     * @param type 
     * @param dayFlag 
     * @returns 
     */
    public static getTimeDate(
        time?: number,
        type?: number,
        dayFlag?: string
    ): string {

        const date = new Date(time);
        if (type === undefined || type === null) {
            type = 4;
        }

        let currentdate: string;
        dayFlag = dayFlag || '-';

        switch (type) {
            case 0:
            case 6:
            default:
                {
                    const flag1 = dayFlag;
                    const flag2 = ":";
                    const year = date.getFullYear();
                    const month = this.getDoubleStringForTimeDate(date.getMonth() + 1);
                    const day = this.getDoubleStringForTimeDate(date.getDate());
                    const hour = this.getDoubleStringForTimeDate(date.getHours());
                    const minute = this.getDoubleStringForTimeDate(date.getMinutes());
                    const secs = this.getDoubleStringForTimeDate(date.getSeconds());
                    currentdate = year + flag1 + month + flag1 + day + " " + hour + flag2 + minute + flag2 + secs;
                }
                break;

            case 1:
                {
                    const flag2 = ":";
                    const hour = this.getDoubleStringForTimeDate(date.getHours());
                    const minute = this.getDoubleStringForTimeDate(date.getMinutes());
                    const secs = this.getDoubleStringForTimeDate(date.getSeconds());
                    currentdate = hour + flag2 + minute + flag2 + secs;
                }
                break;

            case 2:
                {
                    const flag2 = ":";
                    const minute = this.getDoubleStringForTimeDate(date.getMinutes());
                    const secs = this.getDoubleStringForTimeDate(date.getSeconds());
                    currentdate = minute + flag2 + secs;
                }
                break;

            case 3:
                currentdate = this.getDoubleStringForTimeDate(date.getSeconds());
                break;

            case 4:
                {
                    const flag2 = ":";
                    const day = this.getDoubleStringForTimeDate(date.getDate());
                    const hour = this.getDoubleStringForTimeDate(date.getHours());
                    const minute = this.getDoubleStringForTimeDate(date.getMinutes());
                    const secs = this.getDoubleStringForTimeDate(date.getSeconds());
                    currentdate = day + " " + hour + flag2 + minute + flag2 + secs;
                }
                break;

            case 5:
                {
                    const flag1 = dayFlag;
                    const flag2 = ":";
                    const month = this.getDoubleStringForTimeDate(date.getMonth() + 1);
                    const day = this.getDoubleStringForTimeDate(date.getDate());
                    const hour = this.getDoubleStringForTimeDate(date.getHours());
                    const minute = this.getDoubleStringForTimeDate(date.getMinutes());
                    const secs = this.getDoubleStringForTimeDate(date.getSeconds());
                    currentdate = month + flag1 + day + " " + hour + flag2 + minute + flag2 + secs;
                }
                break;

            case 7:
                {
                    const flag1 = dayFlag;
                    const year = date.getFullYear();
                    const month = this.getDoubleStringForTimeDate(date.getMonth() + 1);
                    const day = this.getDoubleStringForTimeDate(date.getDate());
                    const hour = this.getDoubleStringForTimeDate(date.getHours());
                    currentdate = year + flag1 + month + flag1 + day + " " + hour;
                }
                break;

            case 8:
                {
                    const flag1 = dayFlag;
                    const flag2 = ":";
                    const year = date.getFullYear();
                    const month = this.getDoubleStringForTimeDate(date.getMonth() + 1);
                    const day = this.getDoubleStringForTimeDate(date.getDate());
                    const hour = this.getDoubleStringForTimeDate(date.getHours());
                    const minute = this.getDoubleStringForTimeDate(date.getMinutes());
                    currentdate = year + flag1 + month + flag1 + day + " " + hour + flag2 + minute;
                }
                break;

            case 9:
                {
                    const flag1 = dayFlag;
                    const year = date.getFullYear();
                    const month = this.getDoubleStringForTimeDate(date.getMonth() + 1);
                    const day = this.getDoubleStringForTimeDate(date.getDate());
                    currentdate = year + flag1 + month + flag1 + day;
                }
                break;
        }

        return currentdate;
    }


    /**
     * 时间str转number
     * @param str 
     * @returns 
     */
    public static changeStrToNumber(str: string): number {
        while (true) {
            const idx = str.indexOf('-');
            if (idx === -1) {
                break;
            }
            str = str.replace('-', '/');
        }
        const date = new Date(str);
        return date.getTime();
    }
}