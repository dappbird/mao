import { TapSdk } from "../../adapter/TapSdk";
import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { E_Consts } from "../../consts/Consts";
import { E_RegisterType } from "../../data/defs/proto/E_RegisterType";
import { MyServer } from "../../data/MyServer";
import { Player } from "../../data/struct/Player";
import { RoleList } from "../../data/struct/RoleList";
import { Proto } from "../../proto/Proto";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndLoginLoading } from "./WndLoginLoading";


/***登录界面 */
export class WndLogin extends PrefabUIWnd {
    /**账号保存标志 */
    private static rememberAccountFlag = 'account_save';
    /**密码保存标志 */
    private static rememberPasswordFlag = 'password_save';


    public constructor() {
        super();
        this.wndAutoMask = false;
    }


    public init(): void {
        this.loadUIPrefab('login/login');
        this.playMusic();
       
        // WndLoginLoading.loadExcelConfig(undefined);
    }

    //播放背景音乐
    private playMusic() {
        let isOpenMusic = Loader.getLocalStorage(E_Consts.RememberMusicCheckFlag);
        let isOpenEff = Loader.getLocalStorage(E_Consts.RememberEffectCheckFlag);
        if (isOpenEff == null) {
            Loader.setLocalStorage(E_Consts.RememberEffectCheckFlag, 'true');
            Loader.setLocalStorage(E_Consts.RememberEffectVolumeFlag, '1');
        }
        if (isOpenMusic == null) {
            Loader.setLocalStorage(E_Consts.RememberMusicVolumeFlag, '1');
        }
        if (isOpenMusic == null || isOpenMusic == 'true') {
            Loader.setLocalStorage(E_Consts.RememberMusicCheckFlag, 'true');
            AudioMgr.stop('bg');
            AudioMgr.play('bg', null, true, E_Consts.MUSICGROUP);
        }
    }

    protected initPrefabUI(node: cc.Node): void {
        const btn = node.getChildByName('btn_game');
        const accountEditor = node.getChildByName('account').getComponent(cc.EditBox);
        const passwordEditor = node.getChildByName('password').getComponent(cc.EditBox);
        let account = Loader.getLocalStorage(WndLogin.rememberAccountFlag) || '';
        let password = Loader.getLocalStorage(WndLogin.rememberPasswordFlag) || '123456';
        accountEditor.string = account;
        passwordEditor.string = password;
        Button.addDefaultListener(btn, () => {
            account = accountEditor.string.trim();
            if (account.length < 1) {
                SuspendTip.add('请输入账号');
                return;
            }

            password = passwordEditor.string.trim();
            if (password.length < 1) {
                SuspendTip.add('请输入密码');
                return;
            }

            MyServer.initNet((success: boolean) => {
                if (success) {
                    IAsync.on(Proto.reqLogin(account, password, E_RegisterType.LoginOrReg), this, (code: number, userID: number) => {
                        if (0 === code) {
                            WndLogin.setUser(account);
                            WndLogin.setPsw(password);
                            this.getRoleList(userID, account);
                        }
                        else if (code > 0) {
                            switch (code) {
                                default:
                                    console.error('未处理协议reqLogin异常返回：code = ' + code);
                                    break;
                                case 1: //用户已存在
                                    SuspendTip.add('用户名已存在');
                                    break;
                                case 2: //密码错误
                                    SuspendTip.add('账号或密码错误');
                                    break;
                                case 3: //无此用户
                                    SuspendTip.add('找不到用户');
                                    break;
                                case 4: //新建用户失败
                                    SuspendTip.add('账号创建失败，请稍后重试');
                                    break;
                            }
                        }
                        return true;
                    });
                }
            });
        });
    }


    /**
     * 角色信息和区服列表
     * @param userID 
     * @param nickname 
     */
    private getRoleList(userID: number, nickname: string): void {
        IAsync.on(Proto.reqGetRoleList(userID), this, (code: number, roleList: RoleList, servers: string[]) => {
            if (0 === code) {
                const serverID = 1;
                const list = roleList.getRoleList();
                if (list && list.length > 0) {
                    //TODO 找服务器，目前同一台
                    this.loginGame(list[0].playerId, nickname, userID);
                }
                else {
                    this.createRole(userID, serverID, nickname);
                }
            }
            return true;
        });
    }


    /**
     * 创建新角色
     * @param userId 
     * @param serverId 
     * @param nickname 
     */
    private createRole(userId: number, serverId: number, nickname: string): void {
        IAsync.on(Proto.reqCreateRole(userId, serverId, nickname), this, (code: number, playerId: number) => {
            if (0 === code) {
                this.loginGame(playerId, nickname, userId);
            }
            else if (code > 0) {
                switch (code) {
                    default:
                        console.error('未处理协议reqCreateRole异常返回： code = ' + code);
                        break;
                    case 1:
                        SuspendTip.add('昵称重复');
                        break;
                    case 2:
                        SuspendTip.add('创建角色失败');
                        break;
                    case 3:
                        SuspendTip.add('保存角色失败');
                        break;
                }
            }
            return true;
        });
    }


    /**
     * 登陆游戏
     * @param playerId 
     * @param nickname 
     * @param userID 
     */
    private loginGame(playerId: number, nickname: string, userID: number): void {
        IAsync.on(Proto.reqLoginGame(playerId, nickname, userID), this, (code: number, player: Player) => {
            if (0 === code) {
                TapSdk.tapSDKLogin();
                console.log('游戏登陆成功', player.playerId);
                (WndLoginLoading.open() as PrefabUIWnd).openSuccessCloseCb = this;
            }
            else {
                if (1 === code) {
                    SuspendTip.add('找不到角色数据');
                }
            }
            return true;
        });
    }


    /**设置账号存储 */
    public static setUser(name: string) {
        Loader.setLocalStorage(WndLogin.rememberAccountFlag, name);
    }

    /**设置密码存储 */
    public static setPsw(psw: string) {
        Loader.setLocalStorage(WndLogin.rememberPasswordFlag, psw);
    }
}