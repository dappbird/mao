import { E_GameClientConfig } from '../../game/E_GameClientConfig';
import { Loader } from '../io/Loader';
import { HashMap } from '../struct/HashMap';
import { E_Timer } from '../timer/E_Timer';
import { ITimer } from '../timer/ITimer';
import { ApiUtils } from '../utils/ApiUtils';
import { Pool } from '../utils/Pool';
import { StringUtils } from '../utils/StringUtils';
import { MyImage } from './MyImage';


/**帧动画信息 */
class AniInfo {
    /**图集 */
    atlas: cc.SpriteAtlas;
    /**帧数 */
    frames: cc.SpriteFrame[] = [];
    /**开始帧 */
    startIndex = 0;
    /**宽 */
    width = 0;
    /**高 */
    height = 0;
    /**分组 */
    group = '';
    /**动作名 */
    action = '';
}

/**自动停留参数 */
class AniAutoHold {
    /**有效性 */
    active = false;
    /**停留时间 */
    holdTime = 0;
    /**自动释放 */
    autoDestroy = false;
    /**回调 */
    callback: Function;
    /**序号 */
    index = 0;

    private constructor() {
    }

    /**重置参数 */
    public reuse(): void {
        this.active = false;
        this.holdTime = 0;
        this.autoDestroy = false;
        this.callback = undefined;
    }

    /**释放 */
    public destroy(): void {
        Pool.recoverByClass(this);
    }

    /**获取一个，无则生成 */
    public static create(): AniAutoHold {
        const info: AniAutoHold = Pool.createByClass(this);
        info.reuse();
        return info;
    }
}

/**动画播放类型 */
export const enum E_AniPlayType {
    /**循环播放 */
    Loop = 1,
    /**播一次 */
    Once,
}

/**帧动画 */
export class Ani extends MyImage {
    /**总帧数 */
    protected info: AniInfo;
    /**暂停 */
    protected inPause = false;
    /**开始播放时间 */
    protected playStartTime = 0;
    /**累计播放时间 */
    protected playTime = 0;
    /**剩余循环次数 */
    protected loop: number;
    /**帧间隔 */
    protected interval: number;
    /**溜溜球效果 */
    protected yoyo: boolean;
    /**间隔根据实际时间计算 */
    protected realTime: boolean;
    /**播放速度 */
    protected playSpeed = 1;

    /**起始播放帧顺序 */
    protected playStartIndex = 0;
    /**停留信息 */
    protected autoHold: AniAutoHold;
    /**显示节点 */
    protected showNode: MyImage;

    /**
     * 图集动画
     * @param group 图集
     * @param action 动作
     * @param loop 循环次数， <= 0-永久,  > 1-指定播放次数
     * @param interval 帧间隔
     * @param yoyo 溜溜球效果
     * @param realTime 实际时间递进
     * @param selfUpdate 手动更新
     */
    public constructor(group: string, action: string, loop = 0, interval = 0, yoyo = false, realTime = false, selfUpdate = false) {
        super();
        if (action === undefined) {
            action = group;
        }

        group = Ani.getAniFullUrl(group);
        const info = this.info = Ani.getAniInfo(group, action);
        this.width = info.width;
        this.height = info.height;

        //添加显示节点
        const showNode = this.showNode = new MyImage();
        this.addChildAtOrder(showNode, 1);

        //保存参数
        this.setInterval(interval);
        this.yoyo = yoyo;
        this.realTime = realTime;

        //开始播放
        this.play(loop, 0, selfUpdate);
    }

    /**释放 */
    public destroy(): boolean {
        if (this.info) {
            this.info = undefined;
        }
        if (this.autoHold) {
            this.autoHold.destroy();
            this.autoHold = undefined;
        }
        return super.destroy();
    }

    /**设置间隔 */
    public setInterval(v: number) {
        this.interval = v || Ani.DEFAULT_INTERVAL;
    }

    /**悠悠球 */
    public setYoYo(v: boolean) {
        this.yoyo = v;
    }

    /**播放速度 */
    public get speed() {
        return this.playSpeed;
    }

    /**播放速度 */
    public set speed(v: number) {
        this.playSpeed = v;
    }

    /**
     * 重新播放
     * @param loop 
     * @param startIndex 
     * @param resetHold 
     * @param selfUpdate 
     */
    public play(loop = -1, startIndex = 0, resetHold = false, selfUpdate = false): void {
        this.loop = loop || -1;
        this.playStartIndex = startIndex;
        this.playStartTime = this.realTime ? ITimer.getFrameTime() : 0;
        this.playTime = 0;
        if (!selfUpdate) {
            this.autoUpdate();
        }
        if (resetHold && this.autoHold) {
            this.autoHold.reuse();
        }
        this.update(0);
    }

    /**自动更新 */
    public autoUpdate(): void {
        ITimer.clear(this, this.update);
        ITimer.frameLoop(1, this, this.update);
    }

    /**设置被动更新 */
    public setPassiveUpdate(passive = true): void {
        ITimer.clear(this, this.update);
        if (!passive) {
            ITimer.frameLoop(1, this, this.update);
        }
    }

    /**更新 */
    public update(dt?: number): void {
        //统计播放时间
        if (this.realTime) {
            this.playTime = ITimer.getFrameTime() - this.playStartTime;
        }
        else {
            if (this.inPause) {
                return;
            }
            this.playTime += (dt || E_GameClientConfig.DT) * this.playSpeed;
        }

        let holdTime = 0;
        let playComplete = false;
        let playFrameIndex = 0;
        const frameCount = this.frameCount;

        if (frameCount > 0) {
            if (this.loop > 0) {
                const duraction = this.getPlayDuraction();
                playComplete = this.playTime >= duraction;
                if (playComplete) {
                    holdTime = this.playTime - duraction;
                }
            }
            if (playComplete) {
                playFrameIndex = this.yoyo ? 0 : (frameCount - 1);
            }
            else {
                let idx = Math.floor(this.playTime / this.interval) + this.playStartIndex;
                if (this.yoyo) {
                    if (idx < frameCount || frameCount === 1) {
                        playFrameIndex = idx % frameCount;
                    }
                    else {
                        idx -= frameCount;
                        const yoyoCount = frameCount - 1;
                        const tidx = Math.floor(idx / yoyoCount);
                        if (tidx % 2 === 1) {
                            playFrameIndex = 1 + idx % yoyoCount;
                        }
                        else {
                            playFrameIndex = yoyoCount - 1 - idx % yoyoCount;
                        }
                    }

                }
                else {
                    playFrameIndex = idx % frameCount;
                }
            }
        }
        else {
            playComplete = true;
            holdTime = this.playTime;
        }

        //播放完毕了
        if (playComplete) {
            const hold = this.autoHold;
            if (hold && hold.active && hold.holdTime <= holdTime) {
                const lastIndex = hold.index;
                if (hold.callback) {
                    hold.callback();
                }
                if (hold.index === lastIndex && hold.autoDestroy) {
                    this.destroy();
                    return;
                }
            }
        }

        //设置显示对象
        if (playFrameIndex < frameCount) {
            const sprite = this.showNode.getComponent(cc.Sprite);
            sprite.spriteFrame = this.info.frames[playFrameIndex];
        }
    }

    /**有几帧 */
    public get frameCount(): number {
        if (!this.info) {
            return 0;
        }
        return this.info.frames.length;
    }

    /**播放结束后自动停留指定时间并可释放 */
    public onceAutoHold(callback?: Function, holdTime = 0, autoDestroy = true): void {
        let info = this.autoHold;
        if (info) {
            info.reuse();
        }
        else {
            info = this.autoHold = AniAutoHold.create();
        }

        info.active = true;
        info.callback = callback;
        info.holdTime = holdTime;
        info.autoDestroy = autoDestroy;
        info.index++;
    }

    /**暂停播放 */
    public pause(): void {
        this.inPause = true;
    }

    /**恢复播放 */
    public resume(): void {
        this.inPause = false;
    }

    /**获取播放完毕的时间 */
    public getPlayOverTime(): number {
        if (this.loop <= 0) {
            return 0;
        }
        const time = this.getPlayDuraction() - this.playTime;
        return time < 0 ? 0 : time;
    }

    /**获取整个播放耗时 */
    private getPlayDuraction(): number {
        if (this.loop <= 0) {
            return 0;
        }

        let frameCount = this.frameCount * this.loop;
        if (this.yoyo) {
            frameCount += (this.frameCount - 1) * this.loop;
        }
        frameCount -= this.playStartIndex;
        return frameCount * this.interval;
    }

    /**设置已播放时间 */
    public setPlayedTime(duration: number): void {
        this.playTime = duration;
    }

    //////////////////////////////////////////////////////////////////////////////

    /**动画帧信息缓存 */
    private static aniSourceMap = new HashMap<string, AniInfo>();
    /**默认间隔 */
    private static readonly DEFAULT_INTERVAL = 1000 / 20;//E_GameConfig.DT * 2;

    /**获取JSON完整路径 */
    private static getAniFullUrl(url: string): string {
        const dir = 'plist/';
        if (url.indexOf(dir) === -1) {
            url = dir + url;
        }
        if (url.indexOf(ApiUtils.ResURL) === -1) {
            url = ApiUtils.ResURL + url;
        }
        if (!url.endsWith('.plist')) {
            url += '.plist';
        }
        return url;
    }

    /**释放已加载完 */
    public static isLoaded(url: string): boolean {
        const res = Loader.getRes(this.getAniFullUrl(url), cc.SpriteAtlas);
        return res !== undefined && res !== null;
    }

    /**加载完毕回调 */
    private static loadComplete(isAsync: boolean, success: boolean, caller?: any, complete?: Function, args?: any): void {
        if (complete) {
            complete.call(caller, success, args);
        }
    }

    /**预加载 */
    public static preload(url: string, caller?: any, complete?: Function, args?: any): void {
        url = this.getAniFullUrl(url);

        //已加载
        if (!url || this.isLoaded(url)) {
            this.loadComplete(false, true, caller, complete, args);
            return;
        }

        //开始加载
        let isCallback = false;
        Loader.load(url, (atlas: cc.SpriteAtlas, success: boolean) => {
            if (success) {
                success = atlas !== undefined && atlas !== null;
            }
            if (!success) {
                console.error('load ani failed:', url);
            }

            //增加引用 
            if (atlas) {
                atlas.addRef();
            }

            //回调
            if (!isCallback) {
                isCallback = true;
                Ani.loadComplete(true, success, caller, complete, args);
            }
        }, cc.SpriteAtlas);

        //设置超时
        ITimer.once(E_Timer.Second * 3.6, this, () => {
            if (!isCallback) {
                isCallback = true;
                Ani.loadComplete(true, false, caller, complete, args);
            }
        });
    }

    /**创建一个动画 */
    public static createAsync(group: string, action: string, callback?: (ani: Ani, success?: boolean) => void, parent?: cc.Node, playType?: E_AniPlayType, interval?: number, anchory?: number): void {
        playType = playType || E_AniPlayType.Loop;
        if (!parent) {
            console.error('createAnimate parent === undefined', group, action);
        }
        if (this.isLoaded(group)) {
            this.createAfterLoaded(true, group, action, parent, callback, playType, interval, anchory);
        }
        else {
            this.preload(group, this, (success: boolean) => {
                Ani.createAfterLoaded(success, group, action, parent, callback, playType, interval, anchory);
            }, undefined);
        }
    }

    /**最终创建 */
    private static createAfterLoaded(success: boolean, group: string, action: string, parent: cc.Node, callback: (ani: Ani, success?: boolean) => void, playType: E_AniPlayType, interval: number, anchory: number): void {
        if (!callback) {
            return;
        }
        if (!success) {
            callback(undefined, false);
            return;
        }

        //父节点已释放
        if (parent && ApiUtils.isDestroyed(parent)) {
            callback(undefined, true);
            return;
        }

        //创建动画
        const loop = playType === E_AniPlayType.Once ? 1 : 0;
        const ani = new Ani(group, action, loop, interval);
        if (ani) {
            switch (playType) {
                case E_AniPlayType.Once:
                    ani.onceAutoHold();
                    break;

                default:
                    break;
            }
        }

        callback(ani, true);

        if (ani && !ani.parent) {  //没有被添加到场景上
            ani.destroy();
        }
    }

    /**释放动作 */
    public static destroyAni(ani: Ani): void {
        if (ani) {
            ani.destroy();
        }
    }

    /**创建帧动画信息 */
    private static getAniInfo(group: string, action: string): AniInfo {
        group = this.getAniFullUrl(group);
        const asset = Loader.getRes(group) as cc.SpriteAtlas;
        if (!asset) {
            console.error('ani try to use un load res:', group);
            return;
        }

        //检测图集是否已加载
        const key = group + '_$_creator_client_ani_$_' + action;
        let info = this.aniSourceMap.get(key);
        if (info) {
            if (!info.atlas.isValid) {
                console.error('ani try to use invalid res:', group);
            }
            return info;
        }

        let maxw = 0;
        let maxh = 0;
        let minIdx = -1;

        let idx = 0;
        let needAddZero = false;
        const frames: cc.SpriteFrame[] = [];

        //循环直到没有指定图片
        while (true) {
            const frameKey = action + ((idx < 10 && needAddZero) ? '0' : '') + idx;
            const spriteFrame = asset.getSpriteFrame(frameKey);
            if (spriteFrame) {
                frames.push(spriteFrame);

                const size = spriteFrame.getOriginalSize();
                if (size.width > maxw) {
                    maxw = size.width;
                }
                if (size.height > maxh) {
                    maxh = size.height;
                }

                if (minIdx === -1) {
                    minIdx = idx;
                }
                idx++;
                continue;
            }

            //防止下标从1开始
            if (idx === 0) {
                idx++;
                continue;
            }

            //防止_09格式
            if (!needAddZero) {
                idx = 0;
                needAddZero = true;
                continue;
            }

            //防止没写下划线
            if (!StringUtils.endsWith(action, '_')) {
                idx = 0;
                needAddZero = false;
                action += '_';
                continue;
            }

            if (frames.length === 0) {
                console.error('unknown error in ani:', group, name);
                if (ApiUtils.Released) {
                    Ani.preload(group, this);  //防止错误，主动再加载
                }
            }
            break;
        }

        //缓存起来
        info = new AniInfo();
        info.startIndex = minIdx;
        info.frames = frames;
        info.width = maxw;
        info.height = maxh;
        info.atlas = asset;
        info.group = group;
        info.action = action;
        this.aniSourceMap.put(key, info);

        return info;
    }

    /**
     * 获取宽，未知的为0
     * @param url 
     * @param name 
     */
    public static getAniWidth(url: string, name?: string): number {
        const info = this.getAniInfo(url, name || url);
        return info ? info.width : 0;
    }

    /**
     * 获取高，未知的为0
     * @param url 
     * @param name 
     */
    public static getAniHeight(url: string, name?: string): number {
        const info = this.getAniInfo(url, name || url);
        return info ? info.height : 0;
    }

    /**
     * 需要的播放时间
     * @param url 
     * @param name 
     * @param interval 
     * @param startTime 
     * @param timeScale 
     * @param yoyo 
     */
    public static getAniPlayDuration(url: string, name?: string, interval = 0, startTime = 0, timeScale = 1, yoyo = false): number {
        const info = this.getAniInfo(url, name || url);
        if (!info) {
            return 0;
        }
        let frameCount = info.frames.length;
        if (yoyo) {
            frameCount += frameCount - 1;
        }
        if (!interval) {
            interval = Ani.DEFAULT_INTERVAL;
        }
        return (frameCount * interval - startTime) * timeScale;
    }
}