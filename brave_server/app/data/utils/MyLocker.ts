import { ITimer } from "../../api/timer/ITimer";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";


/**
 * 锁的状态
 */
const enum E_LockState {
    /**等待 */
    Wait,
    /**处理中 */
    Process,
    /**失败 */
    Faild,
    /**处理超时 */
    Timeout
}


/**锁 */
class Lock {
    /**序号 */
    public id = 0;
    /**时长 */
    public state = E_LockState.Wait;
    /**等待时间 */
    public delay = 0;
    /**处理时长 */
    public duraction = 0;
    /**锁住的对象 */
    public keyList: string[] = [];

    /** 回调函数*/
    public ps: (s: number) => void;

    /**存储中 */
    public inSaving = false;
    /**存储超时 */
    public savingTimeout = 0;
    /**在缓存池中 */
    private inPool = false;

    /**私有化 */
    private constructor() {

    }


    /**释放 */
    public destroy(): void {
        if (this.inPool) {
            return;
        }

        this.callps(0);
        this.inPool = true;
        Lock.POOL.push(this);

        //数据重置
        this.id = 0;
        this.state = E_LockState.Wait;
        this.inSaving = false;
        this.keyList.length = 0;
    }


    /**
     * 回调
     * @param lockId 
     */
    public callps(lockId: number): void {
        if (this.ps) {
            this.ps(lockId);
            this.ps = null;
        }
    }


    ////
    /**缓存池 */
    private static POOL: Lock[] = [];


    /**
     * 获取一个锁
     */
    public static getLock(): Lock {
        return this.POOL.pop() || new Lock();
    }
}


/**
 * 通用锁
 */
export class MyLocker {
    /**锁的序号 */
    protected LOCK_INDEX = 0;
    /**定时器 */
    protected timer: NodeJS.Timer;
    /**所有锁 */
    protected lockMap: { [key: number]: Lock; } = {};
    /**所有被加锁key的锁id队列 */
    protected waitLockMap: { [key: string]: number[] } = {};
    /**删除列表 */
    private delLockIDList = [];
    /**已释放 */
    private _destroyed = false;


    /**
     * 构造-启动定时器
     */
    public constructor() {
        this.timer = setInterval(() => {
            this.checkTimeoutAndGiveLock();
        }, 16);
    }


    /**
     * 释放
     */
    public destroy(): void {

        if (this._destroyed) {
            return;
        }

        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }

        const map = this.lockMap;
        if (map) {
            this.lockMap = null;
            for (let k in this.lockMap) {
                map[k].destroy();
            }
        }

        this._destroyed = true;
    }


    /**
     * 存储中
     * @param lockId 
     * @param saving 
     */
    public setSaveing(lockId: number, saving: boolean): void {
        const lock = this.lockMap[lockId];
        if (lock) {
            if (!saving || this.isLockActive(lockId)) {
                lock.inSaving = saving;
                if (saving) {
                    lock.savingTimeout = ITimer.getServerTime() + E_TimeConfig.Second * 20;
                }
            }
        }
    }


    /**
     * 锁还有效
     * @param lockId 
     */
    public isLockActive(lockId: number): boolean {
        const lock = this.lockMap[lockId];
        if (lock) {
            if (lock.state === E_LockState.Wait
                || lock.state === E_LockState.Process) {
                return true;
            }
        }
        return false;
    }


    /**
     * 尝试上锁
     * @param keyList 锁住的key
     * @param delay 获取锁的最长等待时间
     * @param duration 预期的处理时长
     * @param belongLockId 归属的锁id
     * @returns -1表示不可能成功，比如旧锁失效，互相等待等，0-失败， > 0-锁id
     */
    public async tryLock(
        keyList: string[],
        delay: number,
        duration: number,
        belongLockId = 0
    ): Promise<number> {

        if (!keyList || 0 === keyList.length) {
            return belongLockId;  //不需要加锁，默认为加不成功
        }

        const lockMap = this.lockMap;

        if (belongLockId !== 0) {
            const oldLock = lockMap[belongLockId];
            if (!oldLock) {
                return -1;       //原来的锁不存在
            }

            //锁还在等待，直接添加
            if (oldLock.state === E_LockState.Wait) {
                this.addWaitLockKey(keyList, oldLock);
                return oldLock.id;
            }

            //正在处理中的，只能继续等待新资源（可能死锁。。。比如互竞技场刚好互相挑战验证）
            if (oldLock.state === E_LockState.Process) {
                const addLockId = this.addProcessLockKey(keyList, oldLock);
                return addLockId;
            }

            //其他状态，锁已失效，等价于不存在
            return 0;
        }

        //添加新锁
        //设置锁参数
        const newLockId = ++this.LOCK_INDEX;
        const newLock = Lock.getLock();
        newLock.id = newLockId;
        newLock.delay = ITimer.getServerTime() + (delay > 0 ? delay : E_GameConfig.LOCK_DELAY);
        newLock.duraction = duration > 0 ? duration : E_GameConfig.LOCK_DURACTION;

        this.addWaitLockKey(keyList, newLock);
        lockMap[newLockId] = newLock;   //必须在 addWaitLockKey 后

        if (this.checkGiveLock(newLockId)) {
            newLock.state = E_LockState.Process;
            newLock.duraction += ITimer.getServerTime();
            return newLockId;
        }

        //进入等待
        return new Promise((ps) => {
            newLock.ps = ps;
        });
    }


    /**
     * 添加等待锁
     * @param keyList 
     * @param selLock 
     */
    private addWaitLockKey(
        keyList: string[],
        selLock: Lock
    ): void {

        const waitMap = this.waitLockMap;
        const lockMap = this.lockMap;

        //进入排队
        for (let keyIdx = 0, keyLen = keyList.length; keyIdx < keyLen; keyIdx++) {
            const key = keyList[keyIdx];
            if (selLock.keyList.indexOf(key) === -1) {
                selLock.keyList.push(key);
            }

            const waitList = waitMap[key];

            if (!waitList) {
                waitMap[key] = [];
                waitMap[key].push(selLock.id);
                continue;       //添加新锁
            }

            if (waitList.indexOf(selLock.id) >= 0) {
                continue;       //当前锁已在列表中
            }

            //根据 等待中的过期时间 排序
            let locked = false;
            for (let waitIdx = waitList.length - 1; waitIdx >= 0; waitIdx--) {
                const lockId = waitList[waitIdx];
                const lock = lockMap[lockId];

                //释放无用锁
                if (!lock) {
                    waitList.splice(waitIdx, 1);
                    continue;
                }

                //根据时间有序插入
                if (lock.state === E_LockState.Wait && selLock.delay < lock.delay) {
                    locked = true;
                    waitList.splice(waitIdx, 0, selLock.id);
                    break;
                }
            }

            if (!locked) {
                waitList.push(selLock.id);
            }
        }
    }


    /**
     * 添加处理锁
     * @param keyList 
     * @param selLock 
     */
    private addProcessLockKey(
        keyList: string[],
        selLock: Lock
    ): number {

        const waitMap = this.waitLockMap;
        const lockMap = this.lockMap;
        const myKeyList = selLock.keyList;
        let lockByOthers = false;   //被其他锁了，但是没有互相等待；互相等待的直接返回-1

        //对新增的key判断
        for (let keyIdx = 0, keyLen = keyList.length; keyIdx < keyLen; keyIdx++) {
            const key = keyList[keyIdx];
            if (myKeyList.indexOf(key) >= 0) {
                continue;            //key已在锁里
            }

            const waitList = waitMap[key];

            if (!waitList || waitList.length === 0) {
                continue;            //资源未占用
            }

            for (let i = waitList.length - 1; i >= 0; i--) {
                const lockId = waitList[0];
                const lock = lockMap[lockId];
                if (lock) {
                    break;
                }
                else {
                    waitList.splice(0, 1);      //释放无用锁
                }
            }

            if (waitList.length === 0) {
                continue;                       //资源未占用
            }

            const otherLockId = waitList[0];
            const otherLock = lockMap[otherLockId];

            if (otherLockId !== selLock.id
                && otherLock.state !== E_LockState.Wait) {
                const otherList = otherLock.keyList;
                if (otherList.length > 0) {
                    for (let myKeyIdx = myKeyList.length - 1; myKeyIdx >= 0; myKeyIdx--) {
                        if (otherList.indexOf(myKeyList[myKeyIdx]) >= 0) {
                            return -1;          //fuck 互相等待资源了
                        }
                    }
                }

                lockByOthers = true;
            }
        }

        if (lockByOthers) {
            return 0;                       //资源已被锁定，但不是互相等待
        }

        //添加所有的key
        for (let keyIdx = 0, keyLen = keyList.length; keyIdx < keyLen; keyIdx++) {
            const key = keyList[keyIdx];
            if (myKeyList.indexOf(key) >= 0) {
                continue;            //key已在锁里
            }

            let waitList = waitMap[key];
            if (!waitList) {
                waitList = waitMap[key] = [];
            }

            myKeyList.push(key);
            waitList.splice(0, 0, selLock.id);      //因为是马上占用，所以放0位
        }

        return selLock.id;
    }


    /**
     * 释放锁
     * @param lockId 
     * @param runCheck 检测新锁获得者
     * @param force 强制删除
     * @returns 
     */
    public release(
        lockId: number,
        runCheck: boolean,
        force = false
    ): void {

        const lock = this.lockMap[lockId];
        if (!lock) {
            return;
        }

        //正在保存的锁不能释放，防止保存一半数据被修改
        if (lock.inSaving && !force) {
            return;
        }

        //锁释放
        delete this.lockMap[lockId];

        //删除锁住对象的等待队列
        const keyList = lock.keyList;
        const keyWaitListMap = this.waitLockMap;

        for (let keyIdx = 0, keyLen = keyList.length; keyIdx < keyLen; keyIdx++) {
            const key = keyList[keyIdx];
            const waitList = keyWaitListMap[key];

            if (!waitList) {
                continue;
            }

            //除锁
            for (let waitIdx = waitList.length - 1; waitIdx >= 0; waitIdx--) {
                if (waitList[waitIdx] === lockId) {
                    waitList.splice(waitIdx, 1);
                }
            }

            //无锁等待，移除
            if (waitList.length === 0) {
                delete keyWaitListMap[key];
            }
        }

        //回收锁
        lock.destroy();

        //释放过锁，马上查看其他等待锁的
        if (runCheck) {
            this.checkTimeoutAndGiveLock();
        }
    }


    /**
     * 检测是否能给锁
     * @param lockKey 
     * @returns 
     */
    private checkGiveLock(lockKey: string | number): boolean {

        const lockMap = this.lockMap;
        const lock = lockMap[lockKey];
        if (lock.inSaving
            || lock.state !== E_LockState.Wait) {
            return false;
        }

        //检测锁都在第0位 or 不存在
        const lockId = lock.id;
        const keyList = lock.keyList;
        const waitMap = this.waitLockMap;

        for (let keyIdx = 0, keyLen = keyList.length; keyIdx < keyLen; keyIdx++) {
            const key = keyList[keyIdx];
            const waitList = waitMap[key];
            if (!waitList) {
                continue;
            }

            //防止无效锁占用
            for (let i = waitList.length - 1; i >= 0; i--) {
                if (lockMap[waitList[0]]) {
                    break;
                }
                waitList.splice(0, 1);  //对应的锁已释放
            }

            if (waitList[0] !== lockId) {
                return false;
            }
        }

        return true;
    }


    /**
     * 检测移除过期锁，回调获取到锁的ps
     */
    protected checkTimeoutAndGiveLock(): void {

        const lockMap = this.lockMap;
        const now = ITimer.getServerTime();

        //删除失效锁
        this.clearTimeoutLock(now);

        //找拿到锁的对象
        for (let k in lockMap) {
            if (this.checkGiveLock(k)) {
                const lock = lockMap[k];
                lock.state = E_LockState.Process;
                lock.duraction += now;
                lock.callps(lock.id);    //确认成功
            }
        }
    }


    /**
     * 删除超时锁
     */
    protected clearTimeoutLock(now: number): void {

        const lockMap = this.lockMap;
        const delList = this.delLockIDList;
        delList.length = 0;

        //循环不做删除，防止意外
        for (let k in lockMap) {
            const lock = lockMap[k];
            if (lock.inSaving) {
                if (lock.savingTimeout < now) {
                    delList.push(lock.id);
                    lock.state = E_LockState.Timeout;
                }
                continue;
            }

            if (lock.state === E_LockState.Wait) {
                if (lock.delay < now) {
                    delList.push(lock.id);
                    lock.state = E_LockState.Faild;
                    lock.callps(0); //确认失败
                }
            }
            else if (lock.state === E_LockState.Process) {
                if (lock.duraction < now) {
                    delList.push(lock.id);
                    lock.state = E_LockState.Timeout;
                }
            }
        }

        //释放无效的锁
        for (let i = delList.length - 1; i >= 0; i--) {
            this.release(delList[i], false);
        }
    }
}