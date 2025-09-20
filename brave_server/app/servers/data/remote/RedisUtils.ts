import { Application, getLogger } from 'pinus';
import { RedisClient } from 'redis';
import { E_TimeConfig } from '../../../data/defs/com/E_TimeConfig';


export default function (app: Application) {
    return new RedisUtils(app);
}



/**
 * redis数据工具
 */
export class RedisUtils {

    /**服务器标志 */
    private static readonly SERVER_FLAG = '_server_id_';

    /**redis */
    protected myRedis: RedisClient = null;


    constructor(private app: Application) {

        const serverType = app.getServerType();
        if (serverType !== 'data') {
            return;
        }

        const redisConfig = app.get('redis');
        const client = this.myRedis = new RedisClient(redisConfig);

        //没有发送信息就n分钟执行一次，防止被服务器主动断开
        {
            const serverId = 0;
            const key = 'REDIS_CONNECTION_HEARTBEAT';
            this.setSS(serverId, key, 1 + '');
            setInterval(async () => {
                try {
                    await this.incID(serverId, key);
                }
                finally {
                }
            }, E_TimeConfig.Second * 8);
        }

        //
        client.on('connect', () => {
            console.log('Client connected to redis...');
        });

        client.on('ready', () => {
            console.log('Client connected to redis and ready to use...');
        });
        client.KEYS("*", (err, res) => {
            // console.log(res);
        });

        client.on('reconnecting', () => {
            console.log('Client reconnecting...');
        });

        client.on('error', (err) => {
            console.log({ err });
        });

        client.on('end', () => {
            console.log('Client disconnected from redis');
        });
    }


    /**
     * 获取客户端
     * @returns 
     */
    private get redisClient(): RedisClient {
        return this.myRedis;
    }


    /**
     * 获取数据
     * @param serverId
     * @param map 
     * @param k 
     * @returns 
     */
    public async hget(
        serverId: number,
        map: string,
        k: string
    ): Promise<string> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps) => {
            this.redisClient.hget(map, k, (err: Error, r: string) => {
                if (err) {
                    getLogger('redis').error(err);
                    ps(null);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
    * 设置
    * @param serverId
    * @param map 
    * @param k 
    * @param v 
    * @returns 
    */
    public async hset(
        serverId: number,
        map: string,
        k: string,
        v: string
    ): Promise<boolean> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps) => {
            this.redisClient.hset(map, k, v, (err: Error, r: number) => {
                if (err) {
                    getLogger('redis').error(err);
                    ps(false);
                }
                else {
                    ps(r === 1 || r === 0);
                }
            });
        });
    }


    /**
     * 当不存在时设置
     * @param serverId
     * @param map 
     * @param k 
     * @param v 
     * @returns 
     */
    public async hsetnx(
        serverId: number,
        map: string,
        k: string,
        v: string
    ): Promise<boolean> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps) => {
            this.redisClient.hsetnx(map, k, v, (err: Error, r: number) => {
                if (err) {
                    getLogger('redis').error(err);
                    ps(false);
                }
                else {
                    ps(r === 1);
                }
            });
        });
    }


    /**
     * 删除表值
     * @param map 
     * @param k 
     * @returns 
     */
    public async hdel(
        serverId: number,
        map: string,
        k: string
    ): Promise<boolean> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps) => {
            this.redisClient.hdel(map, k, (err: Error, r: number) => {
                if (err) {
                    getLogger('redis').error(err);
                    ps(false);
                }
                else {
                    ps(r === 1);
                }
            });
        });
    }


    /**
     * 自增一个键
     * @param serverId
     * @param key 
     * @returns 
     */
    public async incID(
        serverId: number,
        key: string
    ): Promise<number> {

        key = key + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.incr(key, (err: Error, r: number) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 设置
     * @param serverId
     * @param key 
     * @param v 
     */
    public async setSS(
        serverId: number,
        key: string,
        v: string
    ): Promise<boolean> {

        key = key + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.set(key, v, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(true);
                }
            });
        });
    }


    /**
     * 获取
     * @param serverId
     * @param key
     * @returns 
     */
    public async getSS(
        serverId: number,
        key: string
    ): Promise<string> {

        key = key + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.get(key, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
    * 删除
    * @param serverId
    * @param key
    * @returns 
    */
    public async delSS(
        serverId: number,
        key: string | string[]
    ): Promise<string> {

        key = key + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.del(key, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 增加有序集
     * @param serverId
     * @param map 
     * @param score 
     * @param k 
     * @returns 
     */
    public async zadd(
        serverId: number,
        map: string,
        score: number,
        k: string
    ): Promise<string> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zadd(map, score, k, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
    * 有序集个数
    * @param serverId
    * @param map 
    * @returns 
    */
    public async zcard(
        serverId: number,
        map: string
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zcard(map, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 查看分数
     * @param serverId
     * @param map 
     * @param k 
     * @returns 
     */
    public async zscore(
        serverId: number,
        map: string,
        k: string
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zscore(map, k, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 按名次查看排行榜 分数由高到低
     * @param serverId
     * @param map 
     * @param start 
     * @param stop 
     * @param withscores 
     * @returns 
     */
    public async zrevrange(
        serverId: number,
        map: string,
        start: number,
        stop: number,
        withscores = false
    ): Promise<string[]> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            if (withscores) {
                this.redisClient.zrevrange(map, start, stop, 'withscores', (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
            else {
                this.redisClient.zrevrange(map, start, stop, (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
        });
    }


    /**
     * 按分数查看排行榜，分数由高到低
     * @param serverId
     * @param map 
     * @param minScore
     * @param maxScore
     * @param withscores 
     * @returns 
     */
    public async zrevrangebyscore(
        serverId: number,
        map: string,
        minScore: number,
        maxScore: number,
        withscores = false
    ): Promise<string[]> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            if (withscores) {
                this.redisClient.zrevrangebyscore(map, minScore, maxScore, 'withscores', (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
            else {
                this.redisClient.zrevrangebyscore(map, minScore, maxScore, (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
        });
    }


    /**
     * 按名次查看排行榜 分数由低到高
     * @param serverId
     * @param map 
     * @param start 
     * @param stop 
     * @param withscores 
     * @returns 
     */
    public async zrange(
        serverId: number,
        map: string,
        start: number,
        stop: number,
        withscores = false
    ): Promise<string[]> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            if (withscores) {
                this.redisClient.zrange(map, start, stop, 'withscores', (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
            else {
                this.redisClient.zrange(map, start, stop, (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
        });
    }


    /**
     * 按分数查看排行榜 分数由低到高
     * @param serverId
     * @param map 
     * @param minScore 
     * @param maxScore 
     * @param withscores 
     * @returns 
     */
    public async zrangebyscore(
        serverId: number,
        map: string,
        minScore: number,
        maxScore: number,
        withscores = false
    ): Promise<string[]> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            if (withscores) {
                this.redisClient.zrangebyscore(map, minScore, maxScore, 'withscores', (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
            else {
                this.redisClient.zrangebyscore(map, minScore, maxScore, (err: Error, r: any) => {
                    if (err) {
                        pj(err);
                    }
                    else {
                        ps(r);
                    }
                });
            }
        });
    }


    /**
    * 玩家排名 分数由高到低
    * @param serverId
    * @param map 
    * @param k 
    * @returns 
    */
    public async zrevrank(
        serverId: number,
        map: string,
        k: string
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zrevrank(map, k, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
    * 玩家排名 分数由低到高
    * @param serverId
    * @param map 
    * @param k 
    * @returns 
    */
    public async zrank(
        serverId: number,
        map: string,
        k: string
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zrank(map, k, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 移除排行
     * @param serverId
     * @param map 
     * @param k 
     * @returns 
     */
    public async zrem(
        serverId: number,
        map: string,
        k: string
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zrem(map, k, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 根据排名（低->高）删除数据
     * @param serverId
     * @param map 
     * @param startIndex 0-代表第一个
     * @param stopIndex -1-代表最后一个
     * @returns 
     */
    public async zremrangebyrank(
        serverId: number,
        map: string,
        startIndex: number,
        stopIndex: number
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zremrangebyrank(map, startIndex, stopIndex, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 根据分数区间删除
     * @param serverId
     * @param map 
     * @param minScore 
     * @param maxScore 
     * @returns 
     */
    public async zremrangebyscore(
        serverId: number,
        map: string,
        minScore: number,
        maxScore: number
    ): Promise<number> {

        map = map + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.zremrangebyscore(map, minScore, maxScore, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }


    /**
     * 设置过期时间s
     * @param serverId
     * @param key 
     * @param secs 
     * @returns 
     */
    public async expire(
        serverId: number,
        key: string,
        secs: number
    ): Promise<number> {

        key = key + RedisUtils.SERVER_FLAG + serverId;

        return new Promise((ps, pj) => {
            this.redisClient.expire(key, secs, (err: Error, r: any) => {
                if (err) {
                    pj(err);
                }
                else {
                    ps(r);
                }
            });
        });
    }
}