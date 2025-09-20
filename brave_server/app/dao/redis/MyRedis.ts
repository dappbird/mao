
import { getLogger } from "pinus";
import { RedisClient } from "redis";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";


/**
 * redis 数据库配置
 */
export interface MyRedisConfiguration {
    /** 主机 */
    readonly host: string;
    /** 端口 */
    readonly port: number;
    /** 密码 */
    readonly password: string;
    /** 数据库 */
    readonly database: number;
}


/**
 * redis 查询封装
 */
export class MyRedis {
    /**客户端 */
    protected redisClient: RedisClient = null;


    public constructor(config: MyRedisConfiguration) {
        // this.redisClient = require('redis-connection-pool')('myRedisPool', {
        //     host: config.host,
        //     port: 3679,//config.port,
        //     max_clients: 6,
        //     perform_checks: false,
        //     database: config.database,
        //     options: config
        // });
        // (config as ClientOpts).return_buffers = true;
        const client = this.redisClient = new RedisClient(config);

        //没有发送信息就1分钟执行一次，防止被服务器主动断开
        {
            const serverId = 0;
            const key = 'REDIS_CONNECTION_HEARTBEAT' + '_server_id_' + serverId;
            setInterval(async () => {
                try {
                    await this.incID(key);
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
     * 获取数据
     * @param map 
     * @param k 
     * @returns 
     */
    public async hget(map: string, k: string): Promise<string> {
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
    * @param map 
    * @param k 
    * @param v 
    * @returns 
    */
    public async hset(map: string, k: string, v: string): Promise<boolean> {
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
     * @param map 
     * @param k 
     * @param v 
     * @returns 
     */
    public async hsetnx(map: string, k: string, v: string): Promise<boolean> {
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
    public async hdel(map: string, k: string): Promise<boolean> {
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
     * @param k 
     * @returns 
     */
    public async incID(k: string): Promise<number> {
        return new Promise((ps, pj) => {
            this.redisClient.incr(k, (err: Error, r: number) => {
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
     * @param k 
     * @param v 
     */
    public async setSS(k: string, v: string): Promise<boolean> {
        return new Promise((ps, pj) => {
            this.redisClient.set(k, v, (err: Error, r: any) => {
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
     * @param k 
     * @returns 
     */
    public async getSS(k: string): Promise<string> {
        return new Promise((ps, pj) => {
            this.redisClient.get(k, (err: Error, r: any) => {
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
    * @param k 
    * @returns 
    */
    public async delSS(k: string | string[]): Promise<string> {
        return new Promise((ps, pj) => {
            this.redisClient.del(k, (err: Error, r: any) => {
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
     * @param map 
     * @param score 
     * @param k 
     * @returns 
     */
    public async zadd(map: string, score: number, k: string): Promise<string> {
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
    * @param map 
    * @returns 
    */
    public async zcard(map: string): Promise<number> {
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
     * @param map 
     * @param k 
     * @returns 
     */
    public async zscore(map: string, k: string): Promise<number> {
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
     * @param map 
     * @param start 
     * @param stop 
     * @param withscores 
     * @returns 
     */
    public async zrevrange(map: string, start: number, stop: number, withscores = false): Promise<string[]> {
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
     * @param map 
     * @param minScore
     * @param maxScore
     * @param withscores 
     * @returns 
     */
    public async zrevrangebyscore(map: string, minScore: number, maxScore: number, withscores = false): Promise<string[]> {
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
     * @param map 
     * @param start 
     * @param stop 
     * @param withscores 
     * @returns 
     */
    public async zrange(map: string, start: number, stop: number, withscores = false): Promise<string[]> {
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
     * @param map 
     * @param minScore 
     * @param maxScore 
     * @param withscores 
     * @returns 
     */
    public async zrangebyscore(map: string, minScore: number, maxScore: number, withscores = false): Promise<string[]> {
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
    * @param map 
    * @param k 
    * @returns 
    */
    public async zrevrank(map: string, k: string): Promise<number> {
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
    * @param map 
    * @param k 
    * @returns 
    */
    public async zrank(map: string, k: string): Promise<number> {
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
     * @param map 
     * @param k 
     * @returns 
     */
    public async zrem(map: string, k: string): Promise<number> {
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
     * @param map 
     * @param startIndex 0-代表第一个
     * @param stopIndex -1-代表最后一个
     * @returns 
     */
    public async zremrangebyrank(map: string, startIndex: number, stopIndex: number): Promise<number> {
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
     * @param map 
     * @param minScore 
     * @param maxScore 
     * @returns 
     */
    public async zremrangebyscore(map: string, minScore: number, maxScore: number): Promise<number> {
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
     * @param key 
     * @param secs 
     * @returns 
     */
    public async expire(key: string, secs: number): Promise<number> {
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

    /**
    * 移除过期时间s
    * @param key 
    * @returns 
    */
    public async persist(key: string): Promise<number> {
        return new Promise((ps, pj) => {
            this.redisClient.persist(key, (err: Error, r: any) => {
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