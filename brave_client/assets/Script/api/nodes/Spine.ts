import { E_GameClientConfig } from '../../game/E_GameClientConfig';
import { Loader } from '../io/Loader';
import { HashMap } from '../struct/HashMap';
import { E_Timer } from '../timer/E_Timer';
import { ITimer } from '../timer/ITimer';
import { ApiUtils } from '../utils/ApiUtils';
import { MyNode } from './MyNode';


/**spine使用图片资源触发回收上限 */
export const SPINE_MAX_UN_USE_IMAGE_SIZE = 2048 * 2048 * 3;
/**不使用后保留的时间(防止刚刚预加载就被释放) */
const SPINE_RES_KEEP_TIME = 1000 * 60 * 1;


/**
 * 骨骼动画
 */
export class Spine extends MyNode {


    /**骨骼动画名 */
    protected spineName: string = null;
    /**骨骼动画路径 */
    protected spineUrl: string = null;
    /**播放的动作序号 */
    protected playingActionIndex = -1;
    /**自动悬停回调 */
    protected lastAutoHold: Function = null;
    /**当前皮肤 */
    protected curDefaultSkinName: string = null;
    /**当前自定义皮肤 */
    protected curDesignSkinName: string = null;

    /**spine默认更新方法 */
    private sysSpineUpdateFunction: Function = null;
    /**切换皮肤列表 */
    private replaceSkinMap: HashMap<string, string> = null;

    /**set action次数 */
    protected playSetCount = 0;


    /**构造函数 */
    private constructor(skd: sp.SkeletonData, url: string) {
        super();
        this.spineUrl = url;
        this.spineName = url.substring(url.lastIndexOf('/') + 1);
        const sk = this.addComponent(sp.Skeleton);
        if (skd) {
            sk.setAnimationCacheMode(sp.Skeleton.AnimationCacheMode.SHARED_CACHE); //默认缓存
        }
        try {
            sk.skeletonData = skd;
        }
        catch {
            console.error('导入的spine资源有问题：' + this.spineName);
        }

        //增加使用次数
        {
            const useCount = Spine.spUseCountMap.get(url) || 0;
            Spine.spUseCountMap.put(url, useCount + 1);
            if (useCount === 0) {
                Spine.unUseSpineImageSize -= Spine.spImageSizeMap.get(url) || 0;
            }
        }
    }


    /**
     * 销毁当前动画
     * @returns 
     */
    public destroy(): boolean {
        if (!this.destroyed) {
            if (this.curDesignSkinName) {
                this.destroySkin(this.curDesignSkinName, false);
                this.curDesignSkinName = null;
            }
            if (this.replaceSkinMap) {
                this.replaceSkinMap.destroy();
                this.replaceSkinMap = null;
            }
            const sk = this.getComponent(sp.Skeleton);
            if (sk) {
                sk.destroy();
            }

            //减少使用次数
            {
                const url = this.spineUrl;
                const useCount = (Spine.spUseCountMap.get(url) || 0) - 1;
                Spine.spUseCountMap.put(url, useCount, false);
                if (useCount === 0) {
                    Spine.spLastUseTimeMap.put(url, ITimer.getFrameTime()); //更新最近使用时间
                    Spine.unUseSpineImageSize += Spine.spImageSizeMap.get(url) || 0;
                    Spine.checkClearSpineRes();
                }
                else if (useCount < 0) {
                    console.log('spine use count maybe wrong.');
                }
            }
        }
        return super.destroy();
    }


    /**打开染色功能 */
    public openTint() {
        this.getComponent(sp.Skeleton).useTint = true;
    }


    /**空转 */
    private static emptyLoop(): void {
    }


    /**
     * 设置被动更新
     * @param passive 
     */
    public setPassiveUpdate(passive = true): void {
        if (passive) {
            if (this.sysSpineUpdateFunction) {
                console.error('spine passive update maybe error.');
            }
            else {
                this.sysSpineUpdateFunction = (this.sysSkeleton as any).update;
                (this.sysSkeleton as any).update = Spine.emptyLoop;
            }
        }
        else {
            (this.sysSkeleton as any).update = this.sysSpineUpdateFunction;
        }
    }


    /**设置被动更新 */
    public passiveUpdate(dt: number): void {
        if (this.sysSpineUpdateFunction) {
            this.sysSpineUpdateFunction.call(this.sysSkeleton, dt / E_Timer.Second);
        }
    }


    /**获取系统层级的对象 */
    public get sysSkeleton(): sp.Skeleton {
        return this.getComponent(sp.Skeleton);
    }


    /**获取骨骼动画链接地址 */
    public get url(): string {
        return this.spineUrl;
    }


    /**获取名称 */
    public getName(): string {
        return this.spineName;
    }


    /**
     * 设置皮肤
     * @param skin 
     * @returns 
     */
    public setSkin(skin: number | string): boolean {
        let skinName: string;
        if (typeof (skin) === 'number') {
            skinName = this.getSkinName(skin);
        }
        else {
            const idx = this.getSkinIndex(skin);
            if (idx >= 0) {
                skinName = skin;
            }
        }

        if (skinName) {
            const sk = this.sysSkeleton;
            sk.setSkin(skinName);
            if (skinName.indexOf(this.getSelfDesignSkinPrefix()) !== 0) {
                this.curDefaultSkinName = skinName;
            }
            return true;
        }
        else {
            return false;
        }
    }


    /**
     * 根据名称获取皮肤
     * @param name 
     * @returns 
     */
    public getSkinByName(name: string): sp.spine.Skin {
        const sk = this.sysSkeleton;
        if (!sk) {
            return;
        }
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (!skd || !skd.skins) {
            return;
        }

        const list = skd.skins;
        if (!list || list.length <= 0) {
            return;
        }

        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].name === name) {
                return list[i] as any;
            }
        }
    }


    /**
     * 皮肤数量
     * @returns 
     */
    public getSkinNum(): number {
        const sk = this.sysSkeleton;
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd && skd.skins) {
            return skd.skins.length;
        }
        return 0;
    }


    /**
     * 皮肤名
     * @param index 
     * @returns 
     */
    public getSkinName(index: number): string {
        if (index < 0) {
            return;
        }
        const sk = this.sysSkeleton;
        if (!sk) {
            return;
        }
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd && skd.skins && index < skd.skins.length) {
            return skd.skins[index].name;
        }
    }


    /**
     * 皮肤索引
     * @param skin 
     * @returns 
     */
    public getSkinIndex(skin: string): number {
        const sk = this.sysSkeleton;
        if (sk) {
            const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
            if (skd && skd.skins) {
                const skins = skd.skins;
                for (let i = 0; i < skins.length; i++) {
                    if (skins[i].name === skin) {
                        return i;
                    }
                }
            }
        }

        return -1;
    }


    /**
     * 释放皮肤
     * @param skinName 
     * @param reset 
     * @returns 
     */
    public destroySkin(skinName?: string, reset = true): void {
        if (!skinName) {
            skinName = this.curDesignSkinName;
            if (!skinName) {
                return;
            }
        }
        const sk = this.sysSkeleton;
        if (!sk) {
            return;
        }
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (!skd || !skd.skins) {
            return;
        }

        const list = skd.skins;
        if (!list || list.length <= 0) {
            return;
        }

        if (window.jsb) {
            if (this.curDesignSkinName === skinName) {
                sk.setSkin(this.curDefaultSkinName);
                (sk.findSlot(skd.slots[0].name) as any).destroyMyselfSkin(this.curDesignSkinName);
                this.curDesignSkinName = undefined;
            }
            return;
        }

        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].name === skinName) {
                if (reset) {
                    let pf = '';
                    let idx = 0;
                    while (idx < list.length) {
                        const ln = list[idx++].name;
                        if (ln.length > 0 && ln !== 'default') {
                            pf = ln;
                            break;
                        }
                    }
                    sk.setSkin(pf);
                }
                list.splice(i, 1);
                if (this.curDesignSkinName === skinName) {
                    this.curDesignSkinName = undefined;
                }
                break;
            }
        }
    }


    /**
     * 自定义皮肤前缀
     * @returns 
     */
    private getSelfDesignSkinPrefix(): string {
        return '__self_spine_skin_';
    }


    /**
     * 重置替换部位 
     * @param slotName 
     */
    public resetAttachmentBySkin(slotName: string): void {
        if (this.replaceSkinMap) {
            this.replaceSkinMap.remove(slotName);
            this.replaceAttachmentBySkin(slotName, this.curDefaultSkinName);
        }
    }


    /**
     * 替换同一SPINE，不同皮肤内的插槽
     * @param slotName 
     * @param skinName 
     * @returns 
     */
    public replaceAttachmentBySkin(
        slotName: string,
        skinName: string
    ): void {

        if (!slotName || !skinName) {
            return;
        }
        const sk = this.sysSkeleton;
        if (!sk) {
            return;
        }

        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (!skd) {
            return;
        }

        const skin = skd.findSkin(skinName);
        if (!skin) {
            return;
        }

        const slot = sk.findSlot(slotName) as sp.spine.Slot;
        if (!slot) {
            return;
        }

        //自定义皮肤取名
        if (!this.curDesignSkinName) {
            this.curDesignSkinName = this.getSelfDesignSkinPrefix() + this.name;
        }

        //保留更改信息
        if (skinName !== this.curDefaultSkinName) {
            if (!this.replaceSkinMap) {
                this.replaceSkinMap = new HashMap<string, string>();
            }
            this.replaceSkinMap.put(slotName, skinName);
        }

        const slotIndex = slot.data.index;

        //手机端绑定
        if (window.jsb) {
            const skinIdx = this.getSkinIndex(skinName);
            const defaultIdx = this.getSkinIndex(this.curDefaultSkinName);
            (slot as any).setMyselfSkin(slotIndex, skinIdx, defaultIdx, this.curDesignSkinName);
            return;
        }

        //获取自定义皮肤
        let des = this.getSkinByName(this.curDesignSkinName) as any;
        if (!des) {
            const defaultSkin = skd.findSkin(this.curDefaultSkinName);
            des = new sp.spine.Skin(this.curDesignSkinName) as any;
            des.copySkin(defaultSkin as any);
            skd.skins.push(des);
        }

        //去旧的
        {
            const list = [];
            des.getAttachmentsForSlot(slotIndex, list);
            for (let i = list.length - 1; i >= 0; i--) {
                const atta = list[i];
                (des as sp.spine.Skin).removeAttachment(slotIndex, atta.name);
            }
        }

        //添加新的
        {
            const list = [];
            skin.getAttachmentsForSlot(slotIndex, list);
            for (let i = list.length - 1; i >= 0; i--) {
                const atta = list[i];
                des.setAttachment(slotIndex, atta.name, atta.attachment);
            }
        }

        //必须每次设置，不然不起效果
        this.setSkin(this.curDesignSkinName);
    }


    /**得到当前动画的数量 */
    public getActionNum(): number {
        const sk = this.sysSkeleton;
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd && skd.animations) {
            return skd.animations.length;
        }
        return 0;
    }


    /**
     * 得到指定动画的名字
     * @param index 
     * @returns 
     */
    public getActionName(index: number): string {
        if (index < 0) {
            return null;
        }
        const sk = this.sysSkeleton;
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd
            && skd.animations
            && index < skd.animations.length) {
            const ani = skd.animations[index];
            if (ani) {
                return ani.name;
            }
        }

        return null;
    }


    /**
     * 得到指定动画的索引
     * @param actionName 
     * @param keyWord 
     * @returns 
     */
    public getActionIndex(
        actionName: string,
        keyWord = true
    ): number {

        const sk = this.sysSkeleton;
        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd && skd.animations) {
            const anis = skd.animations;
            for (let i = anis.length - 1; i >= 0; i--) {
                if (anis[i].name === actionName) {
                    return i;
                }
            }
            if (keyWord) {
                for (let i = anis.length - 1; i >= 0; i--) {
                    if (anis[i].name.indexOf(actionName) >= 0) {
                        return i;
                    }
                }
            }
        }
        return -1;
    }


    /**
     * 获取当前动画播放一次时间
     * @param timeScale 考虑时间缩放
     * @param whole 无视开始和结束的设置 
     */
    public getPlayDuration(
        action?: number | string,
        timeScale = false,
        whole = false,
        tip = true
    ): number {

        const sk = this.sysSkeleton;
        const cidx = this.getPlayingActionIndex();
        let tidx = cidx;
        if (action !== undefined) {
            tidx = (typeof (action) === 'number') ? action : this.getActionIndex(action);
        }

        if (cidx === tidx) {
            const state = (sk as any)._state as spine.AnimationState;
            if (state) {
                const entry = state.getCurrent(0);
                if (entry) {
                    const ani = entry.animation;
                    if (ani) {
                        let duration = 0;
                        const ad = ani.duration;
                        if (ad <= 0) {
                            duration = E_GameClientConfig.SpineDt;
                        }
                        else {
                            duration = whole ? ad : (entry.animationEnd - entry.animationStart);
                            duration *= E_Timer.Second;
                        }
                        return timeScale ? (entry.timeScale * duration) : duration;
                    }
                }
            }
        }

        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd) {
            const ani = skd.animations[tidx];
            if (ani) {
                const ad = ani.duration;
                if (ad > 0) {
                    return ad * E_Timer.Second;
                }
            }
        }

        if (tip) {
            console.error('can not get animation duraction', this.url);
        }

        return 0;
    }


    /**
     * 获取播放完毕的时间
     * @param timeScale 
     * @returns 
     */
    public getPlayOverTime(timeScale = false): number {

        const sk = this.sysSkeleton;
        const state = (sk as any)._state as spine.AnimationState;

        if (state) {
            const entry = state.getCurrent(0);
            if (entry) {
                const time = entry.nextAnimationLast * E_Timer.Second;
                const all = this.getPlayDuration();
                const pass = time % all;
                if ((pass === 0 && time > 0)
                    || time === all
                    || Math.abs(all - time) < 1) {
                    return 0;    //刚好播放结束
                }
                else {
                    const over = all - pass;
                    return timeScale ? (over * entry.timeScale) : over;
                }
            }
        }

        const skd = sk.skeletonData.getRuntimeData() as spine.SkeletonData;
        if (skd) {
            const ani = skd.animations[this.playingActionIndex];
            if (ani) {
                const ad = ani.duration;
                if (ad > 0 && (sk as any)._accTime !== undefined) {
                    const time = ad - (sk as any)._accTime;
                    return time * E_Timer.Second;
                }
            }
        }

        console.error('can not find AnimationState', this.url);

        return 0;
    }


    /**
     * 设置已播放时间
     * @param duration 
     * @returns 
     */
    public setPlayedTime(duration: number): boolean {
        const sk = this.sysSkeleton;
        const state = (sk as any)._state as spine.AnimationState;
        if (state) {
            const entry = state.getCurrent(0);
            if (entry) {
                entry.animationStart = duration / E_Timer.Second;
                return true;
            }
        }
        return false;
    }


    /**获取当前动作名 */
    public getPlayingActionName(): string {
        // return this.sysSkeleton.animation; //android上获取不到
        return this.getActionName(this.playingActionIndex);
    }


    /**获取当前动作索引 */
    public getPlayingActionIndex(): number {
        return this.playingActionIndex;
    }


    /**是否有此动作 */
    public isHaveAction(actionName: string): boolean {
        const ani = this.sysSkeleton.findAnimation(actionName);
        return ani !== undefined && ani != null;
    }


    /**
     * 获取播放调用次数
     */
    public getPlaySetCount(): number {
        return this.playSetCount;
    }


    /**
     * 播放动画
     * @param action 
     * @param loop 
     * @param speed 
     * @param force 
     * @param startTime 
     * @returns 
     */
    public play(
        action: string | number,
        loop = true,
        speed = 1,
        force = false,
        startTime = 0
    ): number {

        this.playSetCount++;

        const sk = this.sysSkeleton;
        if (!force) {
            force = sk.loop !== loop;
        }
        sk.loop = loop;

        //暂停时不自动启动
        if (sk.timeScale !== 0) {
            sk.timeScale = speed;
        }

        let actionIndex = 0;
        if (typeof action === 'string') {
            actionIndex = this.getActionIndex(action);
            if (actionIndex === -1) {
                console.error(this.name, '找不到动作', action);
                actionIndex = 0;
            }
            action = this.getActionName(actionIndex);
            if (!force && sk.animation === action) {
                return this.playSetCount;
            }
        }
        else {
            if (!force && this.playingActionIndex === action) {
                return this.playSetCount;
            }
            actionIndex = action;
        }

        this.playingActionIndex = actionIndex;
        sk.animation = this.getActionName(actionIndex);

        //开始播放的时间点不一样
        if (startTime > 0) {
            const update = this.sysSpineUpdateFunction || (this.sysSkeleton as any).update;
            if (update) {
                update.call(this.sysSkeleton, startTime / E_Timer.Second);
            }
        }

        return this.playSetCount;
    }


    /**暂停播放 */
    public pause(): void {
        this.sysSkeleton.paused = true;
    }


    /**恢复播放 */
    public resume(): void {
        this.sysSkeleton.paused = false;
    }


    /**
     * 播放结束后自动停留指定时间并可释放(会覆盖上一次的调用)
     * @param callback 
     * @param holdTime 
     * @param autoDestroy 
     */
    public onceAutoHold(
        callback?: Function,
        holdTime = 0,
        autoDestroy = true
    ): void {

        const myself = this;
        const sk = myself.sysSkeleton;

        if (sk.loop) {
            sk.loop = false;    //单改变这个不起效果
            sk.animation = this.getActionName(this.playingActionIndex);
        }

        //保证肯定能回调
        if (myself.lastAutoHold) {
            ITimer.clear(myself, myself.lastAutoHold);
            myself.lastAutoHold(false);
        }

        myself.lastAutoHold = (complete = true) => {
            if (callback) {
                callback(complete);
            }
            if (autoDestroy) {
                myself.destroy();
            }
            myself.lastAutoHold = null;
        };

        const callDelay = myself.getPlayOverTime() + holdTime;
        ITimer.once(callDelay > 0 ? callDelay : 16, myself, myself.lastAutoHold);
    }

    ////////////////////////////////////     


    /**载入中 */
    private static inLoadingUrls = {};
    /**未使用的spine图片面积 */
    private static unUseSpineImageSize = 0;
    /**spine映射表 */
    private static spSkDataMap = new HashMap<string, sp.SkeletonData>();
    /**spine使用次数表*/
    private static spUseCountMap = new HashMap<string, number>();
    /**spine图片资源面积表 */
    private static spImageSizeMap = new HashMap<string, number>();
    /**spine最近使用时间表 */
    private static spLastUseTimeMap = new HashMap<string, number>();


    /**
     * 获取动画（回调后如果没有添加到场景树中，会被自动释放）
     * @param url 
     * @param callback 
     * @param parent 
     * @param args 
     */
    public static createAsync(
        url: string,
        callback: (sp: Spine, args?: any) => void,
        parent?: cc.Node,
        args?: any
    ): void {

        url = this.getSpineFullUrl(url);
        if (!parent) {
            console.error('create spine async parent === undefined', url);
        }
        if (this.isLoaded(url)) {
            if (!ApiUtils.isDestroyed(parent)) {
                const sp = Spine.createSync(url); //提前申请防止释放
                ITimer.callLater(this, () => {
                    callback(sp, args);
                    if (!sp.parent && !sp.destroyed) {
                        sp.destroy();
                    }
                });
            }
            else {
                callback(undefined, args);
            }
        }
        else {
            this.preload(url, this, (success: boolean) => {
                if (success && !ApiUtils.isDestroyed(parent)) {
                    const sp = Spine.createSync(url);
                    callback(sp, args);
                    if (sp && !sp.parent && !sp.destroyed) {
                        sp.destroy();
                    }
                }
                else {
                    if (!success) {
                        console.log('load spine res error. url = ' + url);
                    }
                    callback(undefined, args);
                }
            });
        }
    }


    /**
     * 创建骨骼动画
     * @param url 
     * @returns 
     */
    public static createSync(url: string): Spine {
        const fullUrl = this.getSpineFullUrl(url);
        const skd = Loader.getRes(fullUrl, sp.SkeletonData) as sp.SkeletonData;
        if (skd) {
            return new Spine(skd, fullUrl);
        }
        if (!ApiUtils.Released) {
            console.error('spine un load before create：', url);
        }
    }


    /**
     * 释放spine的模板
     * @param url 
     */
    public static freeSkeleton(url: string): void {
        url = this.getSpineFullUrl(url);
        Loader.releaseRes(url, sp.SkeletonData);
    }


    /**
     * 获取完整的路径
     * @param url 
     * @returns 
     */
    public static getSpineFullUrl(url: string): string {

        if (url.indexOf("spine/") === -1) {
            url = "spine/" + url;
        }
        if (url.indexOf(ApiUtils.ResURL) === -1) {
            url = ApiUtils.ResURL + url;
        }
        return url;
    }


    /**
     * 加载完毕回调
     * @param isAsync 
     * @param success 
     * @param caller 
     * @param complete 
     * @param args 
     * @returns 
     */
    private static loadComplete(
        isAsync: boolean,
        success: boolean,
        caller?: any,
        complete?: Function,
        args?: any
    ): void {
        if (!complete || (caller && ApiUtils.isDestroyed(caller))) {
            return;
        }
        complete.call(caller, success, args, isAsync);
    }


    /**
     * 预加载
     * @param url 
     * @param caller 
     * @param complete 
     * @param args 
     * @returns 
     */
    public static preload(
        url: string,
        caller?: any,
        complete?: Function,
        args?: any
    ): void {

        const myself = this;
        url = myself.getSpineFullUrl(url);

        //已加载
        if (myself.isLoaded(url)) {
            myself.loadComplete(false, true, caller, complete, args);
            return;
        }

        //加入加载
        let retryCount = 0;

        const loadSpine = () => {
            myself.inLoadingUrls[url] = 1;
            Loader.load(url, (skd: any, success: boolean) => {
                myself.inLoadingUrls[url] = 0;
                if (success) {

                    //注册一下
                    const oldSkd = this.spSkDataMap.get(url);
                    if (oldSkd !== skd) {
                        this.spSkDataMap.put(url, skd);
                        if (oldSkd) {
                            console.error('spine skd maybe wrong.');
                        }
                        else {
                            (skd as sp.SkeletonData).addRef();
                            const size = this.caculateAndSaveImageSize(url, skd);
                            this.unUseSpineImageSize += size;
                            this.checkClearSpineRes();
                        }
                    }

                    //回调
                    Spine.loadComplete(true, true, caller, complete, args);
                }
                else {
                    retryCount++;
                    if (retryCount >= 3) {
                        Spine.loadComplete(true, false, caller, complete, args);
                    }
                    else {
                        loadSpine();   //重试
                    }
                }
            }, sp.SkeletonData);
        };

        loadSpine();
    }


    /**
     * 批量载入
     * @param urls 
     * @param caller 
     * @param complete 
     */
    public static preloads(
        urls: string[],
        caller?: any,
        complete?: Function
    ): void {

        let index = -1;
        function loadNext() {
            index++;
            if (index < urls.length) {
                Spine.preload(urls[index], Spine, loadNext);
            }
            else {
                if (complete) {
                    complete.call(caller);
                }
            }
        }
        loadNext();
    }


    /**
     * 指定路径的资源是否已加载
     * @param url 
     * @returns 
     */
    public static isLoaded(url: string): boolean {
        if (url) {
            const sk = Loader.getRes(this.getSpineFullUrl(url), sp.SkeletonData);
            return sk !== undefined && sk !== null;
        }
        return false;
    }


    /**
     * 加载中
     * @param url 
     * @returns 
     */
    public static isInLoading(url: string): boolean {
        return this.inLoadingUrls[url] === 1;
    }


    /**
     * 得到指定动画的名字
     * @param name 
     * @param actionName 
     * @returns 
     */
    public static getSpineActionIndex(
        name: string,
        actionName: string
    ): number {

        const url = this.getSpineFullUrl(name);
        const skd = Loader.getRes(url, sp.SkeletonData) as sp.SkeletonData;
        if (!skd) {
            return -1;
        }

        const data = skd.getRuntimeData() as spine.SkeletonData;
        if (data && data.animations) {
            const anis = data.animations;
            for (let i = 0, len = anis.length; i < len; i++) {
                if (anis[i].name === actionName) {
                    return i;
                }
            }
        }

        return -1;
    }


    /**
     * 获取动画播放一次时间
     * @param name 
     * @param action 
     * @param startTime 
     * @param timeScale 
     */
    public static getSpinePlayDuration(
        name: string,
        action: number | string,
        startTime = 0,
        timeScale = 1
    ): number {

        const url = this.getSpineFullUrl(name);
        const skd = Loader.getRes(url, sp.SkeletonData) as sp.SkeletonData;
        if (!skd) {
            return 0;
        }

        const data = skd.getRuntimeData() as spine.SkeletonData;
        if (!data) {
            return 0;
        }

        let idx = -1;
        if (typeof (action) === 'number') {
            idx = action as number;
        }
        else {
            idx = this.getSpineActionIndex(url, action);
        }

        const ani = data.animations[idx];
        if (!ani) {
            return 0;
        }

        let time = ani.duration * E_Timer.Second - startTime;
        if (timeScale !== 1) {
            time *= timeScale;
        }

        return time;
    }


    /**
     * 计算并存储面积
     * @param url 
     * @param skd 
     */
    private static caculateAndSaveImageSize(
        url: string,
        skd: sp.SkeletonData
    ): number {

        this.spLastUseTimeMap.put(url, ITimer.getFrameTime());

        const t2ds = skd.textures;
        let imgSize = 0;

        //统计面积
        if (t2ds && t2ds.length > 0) {
            for (let i = t2ds.length - 1; i >= 0; i--) {
                if (t2ds[i]) {
                    imgSize += t2ds[i].width * t2ds[i].height;
                }
            }
        }

        //存储信息
        const oldSize = this.spImageSizeMap.get(url);
        this.spImageSizeMap.put(url, imgSize);
        if (oldSize !== imgSize && oldSize !== null) {
            console.error('spine image size maybe wrong. ' + url + ' ' + imgSize + ' !== ' + oldSize);
        }

        return imgSize;
    }


    /**
     * 检查是否需要释放
     */
    private static checkClearSpineRes(): void {
        if (this.unUseSpineImageSize >= SPINE_MAX_UN_USE_IMAGE_SIZE) {
            ITimer.callLater(this, this.clearUnUseSpine);
        }
    }


    /**
     * 清空没有在使用的spine资源
     */
    public static clearUnUseSpine(
        maxUnUseSize = SPINE_MAX_UN_USE_IMAGE_SIZE,
        force = false
    ): void {

        if (!force && this.unUseSpineImageSize < maxUnUseSize) {
            return;
        }

        const nowTime = ITimer.getFrameTime();
        const map = this.spUseCountMap;
        const ks = map.getKeys();
        const vs = map.getValues();

        //删除
        for (let i = vs.length - 1; i >= 0; i--) {
            if (vs[i] > 0) {
                continue;
            }

            const k = ks[i];
            const pass = nowTime - (this.spLastUseTimeMap.get(k) || 0);
            if (pass < SPINE_RES_KEEP_TIME) {
                continue;       //指定时间内的保留
            }

            //执行删除
            map.remove(k);
            const skd = this.spSkDataMap.remove(k);
            if (skd) {
                skd.decRef();
            }

            //删除对应使用面积
            this.unUseSpineImageSize -= this.spImageSizeMap.get(k) || 0;
        }
    }


    /**
     * 获取图片资源面积大小
     * @param url 
     * @returns 
     */
    public static getSpineResImageSize(url: string): number {
        return this.spImageSizeMap.get(url) || 0;
    }
}