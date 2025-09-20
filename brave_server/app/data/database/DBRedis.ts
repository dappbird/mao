import { Application } from "pinus";
import { MyRedis } from "../../dao/redis/MyRedis";
import { DBData } from "./DBData";
import { DBInfo } from "./DBInfo";
import { DBUtils } from "./DBUtils";



/**使用redis缓存 */
export const DB_SAVE_USE_REDIS = true;

/**数据key区分标志 */
const DATA_KEY_SPLIT_FLAG = '<-|->';


/**
 * 等待存储-redis
 */
export class DBRedis extends DBData {

    /**redis链接 */
    protected redisClient: MyRedis = null;

    public constructor(
        app: Application,
        saveDelay: number,
        nextSave: DBData
    ) {
        super(saveDelay, nextSave);
        const redisConfig = app.get('redis');
        this.redisClient = new MyRedis(redisConfig);
    }


    /**移除数据 */
    public async removeData(
        app: Application,
        info: DBInfo
    ): Promise<boolean> {

        if (DB_SAVE_USE_REDIS) {
            const mapName = DBUtils.getMapName(info);
            const dataKey = DBUtils.getDataKey(info);
            const key = mapName + DATA_KEY_SPLIT_FLAG + dataKey;
            await this.redisClient.expire(key, 3600);       //半个小时
        }

        return true;
    }


    /**
     * 存储数据
     * @param app 
     * @param info 
     * @returns 
     */
    public async saveData(
        app: Application,
        info: DBInfo
    ): Promise<boolean> {

        if (DB_SAVE_USE_REDIS) {
            const mapName = DBUtils.getMapName(info);
            const dataKey = DBUtils.getDataKey(info);
            const key = mapName + DATA_KEY_SPLIT_FLAG + dataKey;
            const success = await this.redisClient.setSS(key, info.dbJsonData);
            if (success) {
                await this.redisClient.persist(key);
            }

            return success;
        }

        return true;
    }


    /**
     * 载入数据
     * @param app 
     * @param info 
     * @returns 
     */
    public async loadData(
        app: Application,
        info: DBInfo
    ): Promise<string> {

        if (DB_SAVE_USE_REDIS) {
            const mapName = DBUtils.getMapName(info);
            const dataKey = DBUtils.getDataKey(info);
            const key = mapName + DATA_KEY_SPLIT_FLAG + dataKey;
            const jsonv = await this.redisClient.getSS(key);

            if (jsonv) {
                return jsonv;
            }
        }

        return null;
    }
}