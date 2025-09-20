
import { Connection, createConnection, createPool, MysqlError, Pool, PoolConnection } from "mysql";
import { getLogger } from "pinus";

const logger = getLogger("mysqldb/Mysql", __filename);

/**
 * mysql 数据库配置
 */
export interface MysqlConfiguration {
    /** 主机 */
    readonly host: string;
    /** 端口 */
    readonly port: number;
    /** 用户 */
    readonly user: string;
    /** 密码 */
    readonly password: string;
    /** 数据库 */
    readonly database: string;
}

/**
 * mysql 查询封装
 */
export class Mysql {
    /**错误标记 */
    public static readonly ERR_FLAG = '---IS_SQL~ERR---';

    /**
     * 连接池
     */
    private readonly _pool: Pool;
    /**
     * 创建一个不需要连接的连接用来处理格式化
     */
    private readonly _formatter: Connection;

    /**
     * 实例化 mysql 封装
     * @param conf mysql 配置 
     */
    constructor(conf: MysqlConfiguration) {
        this._pool = this.createPool(conf);
        this._formatter = createConnection(conf);
    }

    /**
     * 创建 mysql 连接池
     * @param conf 
     */
    private createPool(conf: MysqlConfiguration): Pool {
        const pool = createPool(conf);
        pool.on("connection", () => {
            logger.log("pool on connection");
        });
        pool.on("error", (error) => {
            logger.log("pool on error, errno: %s, message: %s, stack: %s", error.errno, error.message, error.stack);
        });
        pool.on("release", () => {
            logger.log("pool on release");
        });
        pool.on("acquire", () => {
            logger.log("pool on acquire");
        });
        return pool;
    }


    /**
     * 获取一个连接
     */
    public async getConn(): Promise<PoolConnection> {
        return new Promise((ps, pj) => {
            return this._pool.getConnection((err: MysqlError, conn: PoolConnection) => {
                return err ? pj(err) : ps(conn);
            });
        });
    }


    /**
     * 格式化 sql 语句  
     * @param sql 
     * @param args 
     */
    public format(sql: string, ...args: (string | number)[]): string {
        return this._formatter.format(sql, args, true);
    }


    /**
     * 回滚
     * @param conn 
     * @param error 
     * @param reject 
     * @returns 
     */
    private rollback(conn: PoolConnection, sql: string, error: any, reject: (error: any) => void) {
        return conn.rollback((rollbackErr: MysqlError) => {
            if (rollbackErr) {
                logger.error("rollback error, error: %o", rollbackErr);
            }

            this.addSqlErrorFlag(error);
            getLogger('mysql').error(sql + "\n" + error);

            conn.release();
            return reject(error);
        });
    }


    /**
     * 添加sql错误标记
     * @param error 
     */
    private addSqlErrorFlag(error: MysqlError): void {
        if (error) {
            error[Mysql.ERR_FLAG] = true;
        }
    }

    /**
     * 执行一条语句
     * @param sql 查询语句
     */
    public async query(sql: string | string[]): Promise<any> {
        const conn = await this.getConn();
        if (!(sql instanceof Array)) {
            return new Promise((ps, pj) => {
                conn.query(sql, (error: MysqlError, result: any, _fields: any) => {
                    conn.release();
                    if (error) {
                        this.addSqlErrorFlag(error);
                        getLogger('mysql').error(sql + "\n" + error);
                        return pj(error);
                    }
                    else {
                        return ps(result);
                    }
                });
            });
        }

        return new Promise((ps, pj) => {

            conn.beginTransaction((transactionErr: MysqlError) => {
                //事务启动失败
                if (transactionErr) {
                    conn.release();
                    this.addSqlErrorFlag(transactionErr);
                    return pj(transactionErr);
                }

                const list = sql;
                const process = (idx: number) => {
                    if (idx >= list.length) {
                        //提交
                        conn.commit((commitErr: MysqlError) => {
                            if (commitErr) {
                                return this.rollback(conn, 'commit', commitErr, pj);
                            }
                            else {
                                conn.release();
                                return ps(0);
                            }
                        });
                    }
                    else {
                        //执行
                        conn.query(list[idx], (queryErr: MysqlError) => {
                            if (queryErr) {
                                this.rollback(conn, list[idx], queryErr, pj);   //出错，回滚
                            }
                            else {
                                process(idx + 1);
                            }
                        });
                    }
                };
                process(0);
            });
        });
    }
}
