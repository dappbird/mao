import { Application, FrontendOrBackendSession, getLogger } from "pinus";
import { ITimer } from "../api/timer/ITimer";
import { DBInfo } from "../data/database/DBInfo";
import { DBUtils } from "../data/database/DBUtils";
import { E_GameConfig } from "../data/defs/com/E_GameConfig";


/**添加锁定与加载类型 */
export type LOCK_LOAD_T = (info: DBInfo) => Promise<boolean>;
/**获取添加锁定与加载类型 */
export type GET_LOCK_LOAD_T = () => LOCK_LOAD_T;


/**
 * 加锁工具
 */
export abstract class LockerUtils {


    /**
     * 默认加锁处理
     * @param app 
     * @param session 
     * @param loadData 自动加载数据，也会自动释放
     * @param processCallback 处理函数，新产生的也会自动释放
     * @param useTimeInfo 
     * @param delay 
     * @param duration 
     * @returns 
     */
    public static async process(
        app: Application,
        session: FrontendOrBackendSession,
        loadData: DBInfo[],
        processCallback: (data: DBInfo[], needSave: DBInfo[], getLockLoad: GET_LOCK_LOAD_T) => Promise<boolean>,
        useTimeInfo: any = null,
        delay: number = E_GameConfig.LOCK_DELAY,
        duration: number = E_GameConfig.LOCK_DURACTION
    ): Promise<boolean> {

        //合法判定
        if (!loadData
            || !processCallback) {
            return false;
        }

        //加锁
        let lockId = 0;
        {
            const lockStartTime = useTimeInfo ? ITimer.getServerTime() : 0;
            const lockKeys: string[] = [];
            for (let i = 0, len = loadData.length; i < len; i++) {
                lockKeys.push(DBUtils.getDataKey(loadData[i]));
            }

            lockId = await app.rpc.mysys.Locker.tryLock(session, lockKeys, delay, duration);

            if (useTimeInfo) {
                useTimeInfo.lock = ITimer.getServerTime() - lockStartTime;
            }
        }

        if (lockId <= 0) {
            return false;
        }

        //处理过程中新增需要存储的数据
        const newSave: DBInfo[] = [];

        //资源中途添加
        let addLock: LOCK_LOAD_T = null;
        const getAddLock = () => {
            if (!addLock) {
                addLock = async (info: DBInfo) => {

                    const startTime = ITimer.getServerTime();
                    let addedId = 0;

                    while (true) {
                        addedId = await app.rpc.mysys.Locker.tryLock(session, [DBUtils.getDataKey(info)], delay, duration, lockId);
                        if (addedId === 0 && ITimer.getServerTime() - startTime < 256) {
                            await ITimer.sleep(16);
                        }
                        else {
                            break;
                        }
                    }

                    if (addedId === 0 || addedId !== lockId) {
                        return false;       //失败
                    }

                    //载入
                    info.dbJsonData = null;     //故意置空来加载信息
                    const loadSuccess = await DBUtils.load(app, session, info);
                    if (!loadSuccess || !info.dbJsonData) {
                        return false;
                    }

                    //反序列化
                    if (info.classData) {
                        if (info.classData.destroy) {
                            info.classData.destroy();
                        }
                        info.classData = null;
                    }

                    DBUtils.parse(info);

                    if (!info.classData) {
                        return false;
                    }

                    //成功
                    newSave.push(info);
                    return true;
                };
            }
            return addLock;
        };


        try {
            //载入
            {
                const loadStartTime = useTimeInfo ? ITimer.getServerTime() : 0;
                for (let i = 0, len = loadData.length; i < len; i++) {
                    await DBUtils.load(app, session, loadData[i]);
                }
                if (useTimeInfo) {
                    useTimeInfo.load = ITimer.getServerTime() - loadStartTime;
                }
            }

            //反序列化
            {
                const parseStartTime = useTimeInfo ? ITimer.getServerTime() : 0;
                for (let i = 0, len = loadData.length; i < len; i++) {
                    DBUtils.parse(loadData[i]);
                }
                if (useTimeInfo) {
                    useTimeInfo.parse = ITimer.getServerTime() - parseStartTime;
                }
            }

            //处理
            {
                const processStartTime = useTimeInfo ? ITimer.getServerTime() : 0;
                const success = await processCallback(loadData, newSave, getAddLock);
                if (useTimeInfo) {
                    let t = ITimer.getServerTime() - processStartTime;
                    if (useTimeInfo.compare) {
                        t -= useTimeInfo.compare;
                    }
                    if (useTimeInfo.snapshotUpdate) {
                        t -= useTimeInfo.snapshotUpdate;
                    }
                    useTimeInfo.process = t;
                }
                if (!success) {
                    return false;
                }
            }

            //查看锁是否还有效
            const lockActive = await app.rpc.mysys.Locker.checkLockActive(session, lockId, true);
            if (!lockActive) {
                return false;
            }

            //序列化
            {
                const stringifyStartTime = useTimeInfo ? ITimer.getServerTime() : 0;
                {
                    for (let i = 0, len = loadData.length; i < len; i++) {
                        DBUtils.stringify(loadData[i], true);
                    }
                    for (let i = 0, len = newSave.length; i < len; i++) {
                        DBUtils.stringify(newSave[i], true);
                    }
                }
                if (useTimeInfo) {
                    useTimeInfo.stringify = ITimer.getServerTime() - stringifyStartTime;
                }
            }

            //存储
            {
                const saveStartTime = useTimeInfo ? ITimer.getServerTime() : 0;
                const s1 = await this.saveDataList(app, session, loadData);
                const s2 = await this.saveDataList(app, session, newSave);
                if (useTimeInfo) {
                    useTimeInfo.save = ITimer.getServerTime() - saveStartTime;
                }
                if (!(s1 && s2)) {
                    return false; //存储失败，罕见
                }
            }
        }
        finally {

            const unlockStartTime = useTimeInfo ? ITimer.getServerTime() : 0;

            //数据回收
            {
                for (let i = 0, len = loadData.length; i < len; i++) {
                    if (loadData[i]) {
                        loadData[i].destroy();
                    }
                }

                for (let i = 0, len = newSave.length; i < len; i++) {
                    if (newSave[i]) {
                        newSave[i].destroy();
                    }
                }
            }

            //解锁
            {
                await app.rpc.mysys.Locker.releaseLock(session, lockId, true);
                if (useTimeInfo) {
                    useTimeInfo.unlock = ITimer.getServerTime() - unlockStartTime;
                }
            }
        }

        return true;
    }


    /**
     * 存储数据
     * @param app 
     * @param session 
     * @param list 
     * @returns 
     */
    private static async saveDataList(
        app: Application,
        session: FrontendOrBackendSession,
        list: DBInfo[]
    ): Promise<boolean> {

        for (let i = 0, len = list.length; i < len; i++) {
            if (!list[i].dbJsonData) {
                continue;
            }
            const success = await DBUtils.save(app, session, list[i]);
            if (!success) {
                getLogger('db').error('save faild. t = ' + list[i].dbType + ', k = ' + list[i].mainKey + '.');
                return false;
            }
        }

        return true;
    }
}