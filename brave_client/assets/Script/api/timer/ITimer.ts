import { MyTimerHandler, Timer } from "./Timer";

/**帧时间更新 */
export const EVENT_TIMER_FRAME_TIME_UPDATE = 'EVENT_TIMER_FRAME_TIME_UPDATE';


/**定时器 */
export class ITimer {

    /**服务端和客户端的时差 */
    private static serverClientDuration = 0;
    /**当前帧 */
    private static currFrame = 0;
    /**当前帧时间 */
    private static currFrameTime = 0;


    /**初始化 */
    public static init(): void {
        this.currFrame = 0;
    }


    /**帧更新 */
    public static frameUpdate(): void {
        this.currFrame++;
        this.currFrameTime = this.getClientTime();
    }


    /**
     * 帧时间
     * @returns 
     */
    public static getDt(): number {
        return Timer.sysTimer.delta;
    }


    /**获取当前时间ms */
    public static getClientTime(): number {
        return Timer.sysTimer.currentTimeMillions();
    }


    /**
     * 获取间隔时间
     * @param time 
     * @param interval 
     * @returns 
     */
    public static getTimeoutInterval(
        time: number,
        interval: number
    ): number {
        const pass = time % interval;
        return interval - pass;
    }


    /**获取当前帧 */
    public static getFrame(): number {
        return this.currFrame;
    }


    /**获取当前帧时间 */
    public static getFrameTime(): number {
        return this.currFrameTime;
    }


    /**获取当前的服务器时间 (ms)*/
    public static setServerTime(time: number, clientTime?: number): void {
        const dt = time - (clientTime || this.getClientTime());
        this.serverClientDuration = dt;
    }


    /**获取当前的服务器时间 (ms) */
    public static getServerTime(): number {
        return this.serverClientDuration + this.getClientTime();
    }


    /**
    * 定时执行一次。
    * @param	delay	延迟时间(单位为毫秒)。
    * @param	caller	执行域(this)。
    * @param	method	定时器回调函数。
    * @param	args	回调参数。
    * @param	timer	关联的定时器
    */
    public static once(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        timer?: Timer
    ): MyTimerHandler {

        if (!method) {
            console.error('try to start once with method undefined');
            return null;
        }

        const th = (timer || Timer.sysTimer).once(delay, caller, method, args);
        return th;
    }


    /**
     * 定时重复执行。
     * @param	delay	间隔时间(单位毫秒)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数。
     * @param timer
     */
    public static loop(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        timer?: Timer
    ): MyTimerHandler {

        if (!method) {
            console.error('try to start loop with method undefined');
            return null;
        }

        const th = (timer || Timer.sysTimer).loop(delay, caller, method, args);
        return th;
    }


    /**
     * 定时执行一次(基于帧率)。
     * @param	delay	延迟几帧(单位为帧)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数
     * @param timer
     */
    public static frameOnce(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        timer?: Timer
    ): MyTimerHandler {

        if (!method) {
            console.error('try to start frameOnce with method undefined');
            return null;
        }

        const th = (timer || Timer.sysTimer).frameOnce(delay, caller, method, args);
        return th;
    }


    /**
     * 定时重复执行(基于帧率)。
     * @param	delay	间隔几帧(单位为帧)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数。
     */
    public static frameLoop(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        timer?: Timer
    ): MyTimerHandler {

        if (!method) {
            console.error('try to start frameLoop with method undefined');
            return null;
        }

        const th = (timer || Timer.sysTimer).frameLoop(delay, caller, method, args);
        return th;
    }


    /**
     * 清理定时器
     * @param caller 
     * @param method 
     * @param timer 
     * @returns 
     */
    public static clear(
        caller: any,
        method: Function,
        timer?: Timer
    ): void {
        if (!method) {
            console.error('try to clear timer with method undefined');
            return;
        }
        (timer || Timer.sysTimer).clear(caller, method);
    }


    /**
     * 清理对象身上的所有定时器。
     * @param	caller 执行域(this)。
     */
    public static clearAll(
        caller: any,
        timer?: Timer
    ): void {
        (timer || Timer.sysTimer).clearAll(caller);
    }


    /**
     * 延迟执行。
     * @param	caller 执行域(this)。
     * @param	method 定时器回调函数。
     * @param	args 回调参数
     * @param timer
     */
    public static callLater(
        caller: any,
        method: Function,
        args?: any[],
        timer?: Timer
    ): void {
        if (!method) {
            console.error('try to callLater with method undefined');
            return;
        }
        (timer || Timer.sysTimer).callLater(caller, method, args);
    }
}