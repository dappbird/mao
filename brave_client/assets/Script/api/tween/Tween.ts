import { Timer } from "../timer/Timer";
import { ApiUtils } from "../utils/ApiUtils";
import { Handler } from "../utils/handler/Handler";
import { Pool } from "../utils/Pool";
import { Ease } from "./Ease";

/**缓动*/
export class Tween {
    /**缓存池的标志 */
    private static readonly POOL_SIGN = "Tween_" + Pool.getSignId();
    /**缓动列表 */
    private static tweenMap: any[] = [];

    /** 缓动对象的props属性到目标值。
    * @param	target 目标对象(即将更改属性值的对象)。
    * @param	props 变化的属性列表，比如{x:100,y:20,ease:Ease.backOut,complete:Handler.create(this,onComplete),update:new Handler(this,onComplete)}。
    * @param	duration 花费的时间，单位毫秒。
    * @param	ease 缓动类型，默认为匀速运动。
    * @param	complete 结束回调函数。
    * @param	delay 延迟执行时间。
    * @param	coverBefore 是否覆盖之前的缓动。
    * @param	autoRecover 是否自动回收，默认为true，缓动结束之后自动回收到对象池。
    * @return	返回Tween对象。
    */
    public static to(target: any, props: any, duration: number, ease?: Function, complete?: Handler | Function, delay = 0, coverBefore = false, autoRecover = true, timer?: Timer): Tween {
        const tween = Pool.getItemByClass(this.POOL_SIGN, Tween) as Tween;
        return tween._create(target, props, duration, ease, complete, delay, coverBefore, true, autoRecover, true, timer);
    }

    /**
     * 从props属性，缓动到当前状态。
     * @param	target 目标对象(即将更改属性值的对象)。
     * @param	props 变化的属性列表，比如{x:100,y:20,ease:Ease.backOut,complete:Handler.create(this,onComplete),update:new Handler(this,onComplete)}。
     * @param	duration 花费的时间，单位毫秒。
     * @param	ease 缓动类型，默认为匀速运动。
     * @param	complete 结束回调函数。
     * @param	delay 延迟执行时间。
     * @param	coverBefore 是否覆盖之前的缓动。
     * @param	autoRecover 是否自动回收，默认为true，缓动结束之后自动回收到对象池。
     * @return	返回Tween对象。
     */
    public static from(target: any, props: any, duration: number, ease?: Function, complete?: Handler | Function, delay = 0, coverBefore = false, autoRecover = true, timer?: Timer): Tween {
        const tween = Pool.getItemByClass(this.POOL_SIGN, Tween) as Tween;
        return tween._create(target, props, duration, ease, complete, delay, coverBefore, false, autoRecover, true, timer);
    }

    /**
     * 清理指定目标对象上的所有缓动。
     * @param	target 目标对象。
     */
    public static clearAll(target: any, recover = false): void {
        if (!target) {
            return;
        }

        const gid = ApiUtils.getCallerHandlerId(target, false);
        if (!gid) {
            return;
        }

        const tweens: any[] = Tween.tweenMap[gid];
        if (!tweens) {
            return;
        }

        for (let i = 0, n = tweens.length; i < n; i++) {
            tweens[i]._clear();
        }

        if (recover) {
            delete Tween.tweenMap[gid];
        }
        else {
            tweens.length = 0;
        }
    }

    /**
     * 清理某个缓动。
     * @param	tween 缓动对象。
     */
    public static clear(tween: Tween): void {
        if (tween) {
            tween.clear();
        }
    }

    //////////////////////////////////////////////////////

    /**更新回调，缓动数值发生变化时，回调变化的值*/
    private _update: Handler | Function;
    /**完成回调 */
    private _complete: Handler | Function;
    /**重播次数，0表示无限循环播放*/
    private _repeat = 1;
    /**当前播放次数*/
    private _completeCount = 0;
    /**目标 */
    private _target: any;
    /**属性集[[属性名，起始值，变化值]] */
    private _props: any[];
    /**总耗时 */
    private _duration = 0;
    /**延迟 */
    private _delay = 0;
    /**开始时间 */
    private _startTime = 0;
    /**已过时间 */
    private _usedTime = 0;
    /**使用缓存池 */
    private _usedPool = false;
    /**延迟参数 [target, props, isTo]*/
    private _delayParam: any[];
    /**定时器 */
    private _timer: Timer;
    /**暂停中 */
    private _inPaused = false;

    /**
     * 缓动函数
     * @param	t 指定当前时间，介于 0 和持续时间之间（包括二者）。
     * @param	b 指定动画属性的初始值。
     * @param	c 指定动画属性的更改总计。
     * @param	d 指定运动的持续时间。
     */
    private _ease: (t: number, b: number, c: number, d: number) => number;

    /**
     * 缓动对象的props属性到目标值。
     * @param	target 目标对象(即将更改属性值的对象)。
     * @param	props 变化的属性列表，比如{x:100,y:20,ease:Ease.backOut,complete:Handler.create(this,onComplete),update:new Handler(this,onComplete)}。
     * @param	duration 花费的时间，单位毫秒。
     * @param	ease 缓动类型，默认为匀速运动。
     * @param	complete 结束回调函数。
     * @param	delay 延迟执行时间。
     * @param	coverBefore 是否覆盖之前的缓动。
     * @return	返回Tween对象。
     */
    public to(target: any, props: any, duration: number, ease?: Function, complete?: Handler, delay = 0, coverBefore = false, timer?: Timer): Tween {
        return this._create(target, props, duration, ease, complete, delay, coverBefore, true, false, true, timer);
    }

    /**
     * 从props属性，缓动到当前状态。
     * @param	target 目标对象(即将更改属性值的对象)。
     * @param	props 变化的属性列表，比如{x:100,y:20,ease:Ease.backOut,complete:Handler.create(this,onComplete),update:new Handler(this,onComplete)}。
     * @param	duration 花费的时间，单位毫秒。
     * @param	ease 缓动类型，默认为匀速运动。
     * @param	complete 结束回调函数。
     * @param	delay 延迟执行时间。
     * @param	coverBefore 是否覆盖之前的缓动。
     * @return	返回Tween对象。
     */
    public from(target: any, props: any, duration: number, ease?: Function, complete?: Handler, delay = 0, coverBefore = false, timer?: Timer): Tween {
        return this._create(target, props, duration, ease, complete, delay, coverBefore, false, false, true, timer);
    }

    /**创建缓动 */
    protected _create(target: any, props: any, duration: number, ease: Function, complete: Handler | Function, delay: number, coverBefore: boolean, isTo: boolean, usePool: boolean, runNow: boolean, timer: Timer): this {
        if (!target) {
            throw new Error("Tween:target is null");
        }

        this._inPaused = false;
        this._timer = timer || Timer.sysTimer;
        this._target = target;
        this._duration = duration;
        this._ease = ease || props.ease || Ease.linearNone;
        this._complete = complete || props.complete;
        this._delay = delay > 0 ? delay : 0;
        this._props = undefined;
        this._usedTime = 0;
        this._startTime = this.nowTime();
        this._usedPool = usePool;
        this._update = props.update;

        if (this._delayParam) {
            this._delayParam = undefined;
        }

        //判断是否覆盖			
        const gid = ApiUtils.getCallerHandlerId(target);
        if (!Tween.tweenMap[gid]) {
            Tween.tweenMap[gid] = [];
        }
        else if (coverBefore) {
            Tween.clearAll(target);
        }
        Tween.tweenMap[gid].push(this);

        //立即执行
        if (runNow) {
            if (this._delay <= 0) {
                this.firstStart(target, props, isTo);
            }
            else {
                this._delayParam = [];
                this._delayParam.push(target, props, isTo);
                this._timer.once(this._delay, this, this.firstStart, this._delayParam);
            }
        }
        else {
            this._initProps(target, props, isTo);
        }

        return this;
    }

    /**设置定时器 */
    public setTimer(timer = Timer.sysTimer): void {
        if (timer === this._timer) {
            return;
        }
        const inPause = this._inPaused;
        if (!inPause) {
            this.pause();
        }

        this._timer = timer;

        if (!inPause) {
            this.resume();
        }
    }

    /**获取当前时间 */
    private nowTime(): number {
        return this._timer.nowTime;
    }

    /**
     * 首次启动
     * @param target 
     * @param props 
     * @param isTo 
     */
    private firstStart(target: any, props: any, isTo: boolean): void {
        if (this._delayParam) {
            this._delayParam = undefined;
        }
        if (ApiUtils.isDestroyed(target)) {
            Tween.clearAll(target, true);
            return;
        }
        this._initProps(target, props, isTo);
        this._beginLoop();
    }

    /**
     * 初始化属性
     * @param target 
     * @param props 
     * @param isTo 
     */
    private _initProps(target: any, props: any, isTo: boolean): void {
        let start: number;
        let end: number;

        this.clearProps();
        const saveProps = this._props = [];

        for (const p in props) {
            if (typeof (target[p]) !== 'number') {
                continue;
            }
            if (isTo) {
                start = target[p];
                end = props[p];
            }
            else {
                start = props[p];
                end = target[p];
                target[p] = start;
            }

            const prop = [];
            prop.push(p, start, end - start);
            saveProps.push(prop);
        }
    }

    /**清空属性 */
    private clearProps(): void {
        if (!this._props) {
            return;
        }
        this._props = null;
    }

    /**开始循环 */
    private _beginLoop(): void {
        this._timer.frameLoop(1, this, this._doEase);
    }

    /**执行缓动**/
    private _doEase(): void {
        this._updateEase(this.nowTime());
    }

    /**更新缓动 */
    protected _updateEase(time: number): void {
        const target = this._target;
        if (!target) {
            return;
        }

        if (ApiUtils.isDestroyed(target)) {
            Tween.clearAll(target, true);
            return;
        }

        const usedTime = this._usedTime = time - this._startTime - this._delay;
        if (usedTime < 0) {
            return;
        }
        if (usedTime >= this._duration) {
            this.complete();
            return;
        }

        //计算属性
        const ratio = usedTime > 0 ? this._ease(usedTime, 0, 1, this._duration) : 0;
        const props = this._props;
        for (let i = 0, n = props.length; i < n; i++) {
            const prop = props[i];
            target[prop[0]] = prop[1] + (ratio * prop[2]);
        }

        this.callUpdate(ratio);
    }

    /**通知变化 */
    protected callUpdate(ratio: number): void {
        if (this._update) {
            if (this._update instanceof Handler) {
                this._update.runWith(ratio);
            }
            else {
                this._update(ratio);
            }
        }
    }

    /**设置当前执行比例**/
    public set progress(v: number) {
        const ut = v * this._duration;
        this._startTime = this.nowTime() - this._delay - ut;
    }

    /**立即结束缓动并到终点*/
    public complete(): void {
        if (!this._target) {
            return;
        }

        //立即执行初始化
        this._timer.runTimerAndDestroy(this, this.firstStart);

        //缓存当前属性
        const target = this._target;
        const props = this._props;

        //设置终点属性
        for (let i = 0, n = props.length; i < n; i++) {
            const prop = props[i];
            target[prop[0]] = prop[1] + prop[2];
        }
        this.callUpdate(1);

        //完成次数自增
        this._completeCount++;

        if (this._repeat > 0
            && this._completeCount >= this._repeat) {
            const c = this._complete;
            this.clear();
            if (c) {
                if (c instanceof Handler) {
                    c.run();
                }
                else {
                    c();
                }
            }
        }
        else {
            this.restart();
        }
    }

    /**
     * 设置开始时间。
     * @param	startTime 开始时间。
     */
    public setStartTime(startTime: number): void {
        this._startTime = startTime;
    }

    /** 回收到对象池。*/
    public recover(): void {
        this._usedPool = true;
        this._clear();
    }

    /**停止并清理当前缓动*/
    public clear(): void {
        if (this._target) {
            this._remove();
            this._clear();
        }
    }

    /**移除 */
    protected _remove(): void {
        const gid = ApiUtils.getCallerHandlerId(this._target, false);
        if (!gid) {
            return;
        }
        const tweens: any[] = Tween.tweenMap[gid];
        if (!tweens || tweens.length === 0) {
            return;
        }
        for (let i = 0, n = tweens.length; i < n; i++) {
            if (tweens[i] === this) {
                tweens.splice(i, 1);
                break;
            }
        }
    }

    /**清理缓动*/
    protected _clear(): void {
        this.pause();
        this._timer.clear(this, this.firstStart);

        this._update = undefined;
        this._complete = undefined;
        this._target = undefined;
        this._ease = undefined;
        this._repeat = 1;

        this.clearProps();

        this._delayParam = null;

        if (this._usedPool) {
            Pool.recover(Tween.POOL_SIGN, this);
        }
    }

    /**
     * 重新开始暂停的缓动。
     */
    public restart(): void {
        this.pause();
        this._usedTime = 0;
        this._startTime = this.nowTime();

        //未启动过
        if (this._delayParam) {
            this._timer.once(this._delay, this, this.firstStart, this._delayParam);
            return;
        }

        //已启动过，赋初始值
        const target = this._target;
        const props = this._props;
        for (let i = 0, n = props.length; i < n; i++) {
            const prop = props[i];
            target[prop[0]] = prop[1];
        }

        this._timer.once(this._delay, this, this._beginLoop);
    }

    /**暂停缓动，可以通过resume或restart重新开始*/
    public pause(): void {
        this._inPaused = true;
        this._timer.clear(this, this._beginLoop);
        this._timer.clear(this, this._doEase);
        this._timer.clear(this, this.firstStart);

        const ut = this.nowTime() - this._startTime - this._delay;
        if (ut < 0) {
            this._usedTime = ut;
        }
    }

    /**恢复暂停的缓动*/
    public resume(): void {
        this._inPaused = false;
        if (this._usedTime >= this._duration) {
            return;
        }

        this._startTime = this.nowTime() - this._usedTime - this._delay;

        if (this._delayParam) {
            if (this._usedTime < 0) {
                this._timer.once(-this._usedTime, this, this.firstStart, this._delayParam);
            }
            else {
                this.firstStart.apply(this, this._delayParam);
            }
        }
        else {
            this._beginLoop();
        }
    }
}