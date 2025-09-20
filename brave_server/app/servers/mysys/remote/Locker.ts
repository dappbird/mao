import { Application } from 'pinus';
import { MyLocker } from '../../../data/utils/MyLocker';


export default function (app: Application) {
    return new Locker(app);
}


/**
 * 加锁工具
 */
export class Locker {

    /**加锁工具 */
    protected locker: MyLocker = null;

    constructor(private app: Application) {
        const serverType = app.getServerType();
        if (serverType === 'mysys') {
            this.locker = new MyLocker();
        }
    }


    /**
     * 尝试上锁
     * @param keys 
     * @param delay 
     * @param duration 
     * @returns -1表示不可能成功，比如旧锁失效，互相等待等，0-失败， > 0-锁id
     */
    public async tryLock(
        keys: string[],
        delay = 0,
        duration = 0,
        belongLockId = 0
    ): Promise<number> {
        const lockId = await this.locker.tryLock(keys, delay, duration, belongLockId);
        return lockId;
    }


    /**
     * 释放锁
     * @param lockId 
     * @param force 
     */
    public async releaseLock(
        lockId: number,
        force: boolean
    ) {
        this.locker.setSaveing(lockId, false);
        this.locker.release(lockId, false, force);
    }


    /**
     * 查看锁是否依旧有效
     * @param lockId 
     * @param updateInSaving 更新为存储中
     * @returns 
     */
    public async checkLockActive(
        lockId: number,
        updateInSaving: boolean
    ): Promise<boolean> {
        if (lockId === 0 || !this.locker.isLockActive(lockId)) {
            return false;
        }
        if (updateInSaving) {
            this.locker.setSaveing(lockId, true);
        }
        return true;
    }
}