import { Application, FrontendSession } from 'pinus';
import { DBInfo } from '../../../data/database/DBInfo';
import { E_DBType } from '../../../data/defs/data_base/E_DBType';
import { E_MsgCode } from '../../../data/defs/proto/E_MsgCode';
import { E_RegisterType } from '../../../data/defs/proto/E_RegisterType';
import { SDPlayer } from '../../../data/server/SDPlayer';
import { SDRole } from '../../../data/server/SDRole';
import { SDUser } from '../../../data/server/SDUser';
import { User } from '../../../data/struct/User';
import { ExceptionUtils } from '../../../utils/ExceptionUtils';
import { LockerUtils } from '../../../utils/LockerUtils';


export default function (app: Application) {
    return new EntryHandler(app);
}


export class EntryHandler {

    constructor(private app: Application) {

    }


    /**
     * 断线重连
     * @param msg 
     * @param session 
     */
    public async reLogin(msg: any, session: FrontendSession) {

        const token: string = msg.token || '';
        const sps = token.split('`~,~`');
        if (sps.length < 3) {
            return {
                c: 1
            };
        }

        const playerId = Number(sps[0]);
        const nickname = sps[1];
        const userId = Number(sps[2]);

        const player = await SDPlayer.getPlayerById(this.app, session, playerId, nickname, userId, true);
        if (player) {
            return {
                c: E_MsgCode.Success,
                m: player
            };
        }
        else {
            return {
                c: E_MsgCode.PlayerNotFind,
                i: playerId
            };
        }
    }


    /**
     * 登陆游戏
     * @param msg 
     * @param session 
     */
    public async loginGame(msg: any, session: FrontendSession) {

        const playerId: number = msg.player_id;
        const nickname: string = msg.nick_name || '';
        const userId: number = msg.user_id;

        //TODO token 验证

        try {
            const player = await SDPlayer.getPlayerById(this.app, session, playerId, nickname, userId, true);
            if (player) {
                return {
                    c: E_MsgCode.Success,
                    m: player
                };
            }
            else {
                return {
                    c: E_MsgCode.PlayerNotFind,
                    i: playerId
                };
            }
        }
        catch (e) {
            return ExceptionUtils.defaultRespone(e);
        }
    }


    /**
     * 创建新角色
     * @param msg 
     * @param session 
     */
    public async createRole(msg: any, session: FrontendSession) {

        const userId: number = msg.user_id;
        const serverId: number = msg.server_id;
        const nickname: string = msg.nick_name;

        const playerId = await SDRole.create(this.app, session, userId, serverId, nickname);

        if (playerId > 0) {
            return {
                c: 0,
                m: [playerId, nickname]
            };
        }
        else if (playerId === -1) {
            return {
                c: -playerId,
                m: 'nickname exist.'
            };
        }
        else if (playerId === -2) {
            return {
                c: -playerId,
                m: 'create id faild.'
            };
        }
        else if (playerId === -3) {
            return {
                c: -playerId,
                m: 'save id faild.'
            };
        }
        else {
            return {
                c: playerId,
                m: 'unknown error.'
            };
        }
    }


    /**
     * 获取角色列表
     * @param msg 
     * @param session 
     */
    public async roleList(msg: any, session: FrontendSession) {
        try {
            const userID: number = msg.user_id;
            let roleList: string = null;

            //角色列表
            await LockerUtils.process(
                this.app,
                session,
                [DBInfo.create().init(E_DBType.RoleList, userID)],
                async (datas: DBInfo[]) => {
                    roleList = datas[0].dbJsonData;
                    return false;
                }
            );

            //区服列表
            const server = '';

            return {
                c: E_MsgCode.Success,
                m: [roleList, [server]]
            };
        }
        catch (e) {
            return ExceptionUtils.defaultRespone(e);
        }
    }


    /**登陆
     * @param  {Object}   msg     request message
     * @param  {Object}   session current session object
     */
    public async login(msg: any, session: FrontendSession) {
        
        const account: string = msg.account;
        const password: string = msg.password;
        const channel: string = msg.channel || '';
        const rtype: E_RegisterType = msg.register || E_RegisterType.Login;

        try {
            //注册
            if (rtype === E_RegisterType.Register) {
                return await this.registerUser(session, account, password, channel);
            }

            //获取信息
            const jsonv: string = await SDUser.getUser(this.app, session, account, channel);
            if (jsonv) {
                const user = User.create(jsonv);
                if (user.password === password) {
                    return {
                        c: E_MsgCode.Success,
                        m: user.userId
                    };
                }
                else {
                    return {        //密码错误
                        c: 2,
                        m: 'account or password error.'
                    };
                }
            }
            else {
                if (rtype === E_RegisterType.LoginOrReg) {
                    const r = await this.registerUser(session, account, password, channel);
                    return r;
                }
                else {
                    return {
                        c: 3,
                        m: 'can not find user.'
                    };
                }
            }
        }
        catch (e) {
            return ExceptionUtils.defaultRespone(e);
        }
    }


    /**
     * 创建新用户
     * @param session 
     * @param account 
     * @param password 
     * @param channel 
     * @returns 
     */
    private async registerUser(session: FrontendSession, account: string, password: string, channel = '') {
        const r: number = await SDUser.register(this.app, session, account, channel, password);
        if (r > 0) {
            return {
                c: E_MsgCode.Success,
                m: r
            }
        }
        if (r === -1) {
            return {
                c: 1,
                m: 'user already exist.'
            };
        }
        if (r === -2) {
            return {
                c: 4,
                m: 'create user error.'
            };
        }

        return {
            c: 99,
            m: 'register user unknow r = ' + r + '.'
        };
    }
}