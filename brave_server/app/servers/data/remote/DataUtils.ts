import { Application, FrontendOrBackendSession, RemoterClass } from 'pinus';
import { DBInfo } from '../../../data/database/DBInfo';
import { DBMemory } from '../../../data/database/DBMemory';
import { DBMysql } from '../../../data/database/DBMysql';
import { DBRedis, DB_SAVE_USE_REDIS } from '../../../data/database/DBRedis';
import { DBUtils } from '../../../data/database/DBUtils';
import { E_TimeConfig } from '../../../data/defs/com/E_TimeConfig';
import { RedisUtils } from './RedisUtils';


export default function (app: Application) {
    return new DataUtils(app);
}


// UserRpc的命名空间自动合并
declare global {
    interface UserRpc {
        data: {
            // 一次性定义一个类自动合并到UserRpc中
            DataUtils: RemoterClass<FrontendOrBackendSession, DataUtils>;
            RedisUtils: RemoterClass<FrontendOrBackendSession, RedisUtils>;
        };
    }
}


/**
 * 数据工具
 */
export class DataUtils {

    /**redis存储 */
    protected memoryDB: DBMemory = null;
    /**redis存储 */
    protected redisDB: DBRedis = null;
    /**mysql存储 */
    protected mysqlDB: DBMysql = null;


    constructor(private app: Application) {

        const serverType = app.getServerType();
        if (serverType !== 'data') {
            return;
        }

        if (DB_SAVE_USE_REDIS) {
            this.mysqlDB = new DBMysql(E_TimeConfig.Minute * 3, null);
            this.redisDB = new DBRedis(this.app, E_TimeConfig.Second * 6, this.mysqlDB);
            this.memoryDB = new DBMemory(0, this.redisDB);
        }
        else {
            this.mysqlDB = new DBMysql(E_TimeConfig.Second * 150, null);
            this.redisDB = new DBRedis(this.app, 0, this.mysqlDB);
            this.memoryDB = new DBMemory(0, this.redisDB);
        }

        //设置存储周期
        this.mysqlDB.processSave(app, 20);
        this.redisDB.processSave(app, 20);
        this.memoryDB.processSave(app, 20);
    }


    /**
     * 加载数据
     * @param info 
     */
    public async loadData(info: DBInfo): Promise<string> {
        const key = DBUtils.getDataKey(info);
        let jsonv = this.memoryDB.getWaitSave(this.app, key);
        if (!jsonv) {
            jsonv = await this.memoryDB.getDataByLoad(this.app, null, info);
        }
        return jsonv;
    }


    /**
     * 存储数据
     * @param info 
     */
    public async saveData(info: DBInfo): Promise<boolean> {
        this.memoryDB.addWaitSave(info);
        return true;
    }
}