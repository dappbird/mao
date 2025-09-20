import { ApiUtils } from "../utils/ApiUtils";
import { ComHandler } from "../utils/handler/ComHandler";
import { CallLater } from "./CallLater";


/**
 * 基础定时器
 */
export class Timer {

    /**系统默认定时器 */
    public static sysTimer = new Timer(false);
    /**句柄池 */
    private static handlerPool: MyTimerHandler[] = [];

    /** 时间缩放*/
    private scale = 1;
    /** 当前帧开始的时间*/
    private currTime = 0;
    /** 当前的帧数*/
    private currFrame = 0;

    /** 两帧之间的时间间隔ms*/
    private dt = 0;
    /**上次更新时间 */
    private lastTime = 0;

    /**句柄映射表 */
    private handlerKeyMap = { number: MyTimerHandler };
    /**工作句柄 */
    private workHandlers: MyTimerHandler[] = [];
    /**空闲句柄 */
    private idleHandlers: MyTimerHandler[] = [];


    /**构造函数 */
    public constructor(autoActive = true) {
        if (autoActive && Timer.sysTimer) {
            Timer.sysTimer.frameLoop(1, this, this.autoUpdate);
        }
        this.currTime = this.lastTime = this.currentTimeMillions();
    }


    /**释放 */
    public destroy(): void {
        if (this === Timer.sysTimer) {
            return; //系统默认定时器永不释放
        }
        Timer.sysTimer.clear(this, this.autoUpdate);
        this.clearHandlers(true);
    }


    /**两帧之间的时间间隔ms*/
    get delta(): number {
        return this.dt;
    }


    /**已过时间 */
    get nowTime(): number {
        return this.currTime;
    }


    /**当前时间 */
    public currentTimeMillions(): number {
        return Date.now();
    }


    /**自动更新 */
    private autoUpdate(): void {
        const nowTime = this.currentTimeMillions();
        this.update(nowTime);
    }


    /**帧循环处理*/
    public update(
        nowTime: number
    ): void {

        if (this.scale <= 0) {
            this.lastTime = nowTime;
            this.dt = 0;
            return;
        }

        const currFrame = this.currFrame + this.scale;
        const pass = nowTime - this.lastTime;
        const awake = pass > 30000;
        const dt = pass * this.scale;
        const currTime = this.currTime + dt;

        //保存数据
        this.lastTime = nowTime;
        this.currTime = currTime;
        this.currFrame = currFrame;
        this.dt = dt;

        //处理handler
        const handlerList = this.workHandlers;
        let idleHandlerCount = 0;

        for (let i = 0, n = handlerList.length; i < n; i++) {
            const handler = handlerList[i];
            if (handler.caller && ApiUtils.isDestroyed(handler.caller)) {
                this.clearAll(handler.caller);
            }

            if (!handler.method) {
                idleHandlerCount++;
                continue;
            }

            const t = handler.userFrame ? currFrame : currTime;
            if (t < handler.exeTime) {
                continue;
            }

            if (!handler.repeat) {
                handler.run(true);
                continue;
            }

            if (!handler.jumpFrame || awake) {
                handler.exeTime += handler.delay;
                handler.run(false);
                if (t > handler.exeTime) {
                    //如果执行一次后还能再执行，做跳出处理，如果想用多次执行，需要设置jumpFrame=true
                    handler.exeTime += Math.ceil((t - handler.exeTime) / handler.delay) * handler.delay;
                }
            }
            else {
                while (t >= handler.exeTime) {
                    handler.exeTime += handler.delay;
                    handler.run(false);
                }
            }
        }

        //按时清理
        if (idleHandlerCount > 16 || currFrame % 180 === 0) {
            this.clearHandlers();
        }
    }


    /**
     * 清空无效句柄
     * @param allRecover 
     */
    private clearHandlers(allRecover = false): void {
        const work = this.workHandlers;
        if (allRecover) {
            for (let i = 0, n = work.length; i < n; i++) {
                this.recoverHandler(work[i]);
            }
            work.length = 0;
        }
        else {
            const idle = this.idleHandlers;
            for (let i = 0, n = work.length; i < n; i++) {
                const handler = work[i];
                if (handler.method) {
                    idle.push(handler);
                }
                else {
                    this.recoverHandler(handler);
                }
            }

            //切换闲忙列表
            this.workHandlers = idle;
            this.idleHandlers = work;
            this.idleHandlers.length = 0;
        }
    }


    /**
     * 回收句柄 handler clear 后会被自动回收
     * @param handler 
     */
    private recoverHandler(handler: MyTimerHandler): void {
        if (handler) {
            handler.destroy();
            if (Timer.handlerPool.indexOf(handler) === -1) {
                Timer.handlerPool.push(handler);
            }
        }
    }


    /**
     * 创建定时器句柄
     * @param useFrame 帧定时器
     * @param repeat 是否重复
     * @param delay 延迟
     * @param caller 调用者
     * @param method 回调函数
     * @param args 回调参数
     * @param coverBefore 覆盖直接痛调用者同函数的句柄
     * @returns 
     */
    public createHandle(
        useFrame: boolean,
        repeat: boolean,
        delay: number,
        caller: any,
        method: Function,
        args: any[],
        coverBefore: boolean
    ): MyTimerHandler {

        //如果延迟为0，则立即执行
        if (!delay) {
            if (method) {
                method.apply(caller, args);
            }
            return null;
        }

        if (coverBefore) {
            const oldHandler = this.getHandler(caller, method);
            if (oldHandler) {
                oldHandler.destroy();
            }
        }

        const handler = Timer.handlerPool.pop() || (new MyTimerHandler());

        //赋值
        handler.timer = this;
        handler.caller = caller;
        handler.method = method;
        handler.args = args;

        handler.repeat = repeat;
        handler.delay = delay;
        handler.userFrame = useFrame;
        handler.exeTime = delay + (useFrame ? this.currFrame : (this.currTime + this.currentTimeMillions() - this.lastTime));
        handler.jumpFrame = false;

        //初始化KEY并进入工作池
        this.setHandlerIndex(handler);

        return handler;
    }


    /**设置句柄索引 */
    private setHandlerIndex(handler: MyTimerHandler): void {
        const key = MyTimerHandler.getHandlerKey(handler.caller, handler.method);
        handler.key = key;
        this.handlerKeyMap[key] = handler;
        this.workHandlers.push(handler);
    }


    /**
     * 获取句柄
     * @param caller 
     * @param method 
     * @returns 
     */
    private getHandler(
        caller: any,
        method: Function
    ): MyTimerHandler {
        const key = MyTimerHandler.getHandlerKey(caller, method);
        return this.handlerKeyMap[key];
    }


    /**
      * 释放句柄，回收统一在recover进行
      * @param handler 
      */
    public destroyHandler(
        handler: MyTimerHandler,
        comeFromClear = false
    ): void {

        if (!handler) {
            return;
        }

        if (handler.key) {
            if (handler === this.handlerKeyMap[handler.key]) {
                delete this.handlerKeyMap[handler.key];
            }
            else {
                console.warn('maybe error in Timer handler, map item !== current handler.');
            }
        }

        if (!comeFromClear) {
            handler.destroy();
        }
    }


    /**
     * 定时执行一次。
     * @param	delay	延迟时间(单位为毫秒)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数。
     * @param	coverBefore	是否覆盖之前的延迟执行，默认为 true 。
     */
    public once(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        coverBefore = true
    ): MyTimerHandler {
        return this.createHandle(false, false, delay, caller, method, args, coverBefore);
    }


    /**
     * 定时重复执行。
     * @param	delay	间隔时间(单位毫秒)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数。
     * @param	coverBefore	是否覆盖之前的延迟执行，默认为 true 。
     * @param	jumpFrame 时钟是否跳帧。基于时间的循环回调，单位时间间隔内，如能执行多次回调，出于性能考虑，引擎默认只执行一次，设置jumpFrame=true后，则回调会连续执行多次
     */
    public loop(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        coverBefore = true,
        jumpFrame = false
    ): MyTimerHandler {
        const handler = this.createHandle(false, true, delay, caller, method, args, coverBefore);
        if (handler) {
            handler.jumpFrame = jumpFrame;
        }
        return handler;
    }


    /**
     * 定时执行一次(基于帧率)。
     * @param	delay	延迟几帧(单位为帧)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数。
     * @param	coverBefore	是否覆盖之前的延迟执行，默认为 true 。
     */
    public frameOnce(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        coverBefore = true
    ): MyTimerHandler {
        return this.createHandle(true, false, delay, caller, method, args, coverBefore);
    }


    /**
     * 定时重复执行(基于帧率)。
     * @param	delay	间隔几帧(单位为帧)。
     * @param	caller	执行域(this)。
     * @param	method	定时器回调函数。
     * @param	args	回调参数。
     * @param	coverBefore	是否覆盖之前的延迟执行，默认为 true 。
     */
    public frameLoop(
        delay: number,
        caller: any,
        method: Function,
        args?: any[],
        coverBefore = true
    ): MyTimerHandler {
        return this.createHandle(true, true, delay, caller, method, args, coverBefore);
    }


    /** 返回统计信息。*/
    public toString(): string {
        return " handlers:" + this.workHandlers.length + " pool:" + Timer.handlerPool.length;
    }


    /**
     * 清理定时器。
     * @param	caller 执行域(this)。
     * @param	method 定时器回调函数。
     */
    public clear(
        caller: any,
        method: Function
    ): void {
        const handler = this.getHandler(caller, method);
        if (handler) {
            handler.destroy();
        }
    }


    /**
     * 清理对象身上的所有定时器。
     * @param	caller 执行域(this)。
     */
    public clearAll(caller: any): void {
        if (!caller) {
            return;
        }
        const list = this.workHandlers;
        for (let i = 0, n = list.length; i < n; i++) {
            if (list[i].caller === caller) {
                list[i].destroy();
            }
        }
    }


    /**
     * 延迟执行。
     * @param	caller 执行域(this)。
     * @param	method 定时器回调函数。
     * @param	args 回调参数。
     */
    public callLater(
        caller: any,
        method: Function,
        args?: any[]
    ): void {
        CallLater.sysCallLater.callLater(caller, method, args);
    }


    /**
     * 立即执行 callLater 。
     * @param	caller 执行域(this)
     * @param	method 定时器回调函数
     */
    public runCallLater(caller: any, method: Function): void {
        CallLater.sysCallLater.runCallLater(caller, method);
    }


    /**
     * 立即提前执行定时器，执行之后从队列中删除
     * @param	caller 执行域(this)。
     * @param	method 定时器回调函数。
     */
    public runTimerAndDestroy(caller: any, method: Function): void {
        const handler = this.getHandler(caller, method);
        if (handler && handler.method) {
            handler.run(true);
        }
    }


    /**暂停时钟*/
    public pause(): void {
        this.scale = 0;
    }


    /**恢复时钟*/
    public resume(): void {
        this.scale = 1;
    }
}



/**
 * 定时器句柄
 */
export class MyTimerHandler extends ComHandler {
    /**重复执行 */
    repeat: boolean;
    /**延迟 */
    delay: number;
    /**帧循环（true-帧,false-时间） */
    userFrame: boolean;
    /**下次执行时间 */
    exeTime: number;
    /**跳帧 */
    jumpFrame: boolean;
    /**归属定时器 */
    timer: Timer = null;


    /**清空 */
    public destroy(): this {
        if (this.timer) {
            this.timer.destroyHandler(this, true);
            this.timer = null;
        }
        return super.destroy();
    }
}