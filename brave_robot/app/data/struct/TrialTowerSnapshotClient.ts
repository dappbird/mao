import { Byte } from '../../api/io/Byte';
import { PlayerSnapshot } from './PlayerSnapshot';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**试练塔-排行榜用属性枚举*/
export const enum E_TrialTowerSnapshotClient {
	/**玩家*/
	PLAYER = 0,
	/**当前层数*/
	STAGE_INDEX = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**试练塔-排行榜用*/
export class TrialTowerSnapshotClient {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_TRIAL_TOWER_SNAPSHOT_CLIENT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_TRIAL_TOWER_SNAPSHOT_CLIENT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: TrialTowerSnapshotClient[] = [];

	/**创建入口*/
	public static create(json?: string): TrialTowerSnapshotClient {
		const c = this.POOL.pop() || new TrialTowerSnapshotClient();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**玩家*/
	protected _player: PlayerSnapshot = null;
	/**当前层数 (uint16)*/
	protected _stageIndex: number;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (TrialTowerSnapshotClient.POOL.indexOf(this) === -1) {
			TrialTowerSnapshotClient.POOL.push(this);
		}
	}

	/**玩家*/
	public get player() {
		return this._player;
	}


	/**当前层数*/
	public get stageIndex() {
		return this._stageIndex;
	}


	/**当前层数*/
	public set stageIndex(v: number) {
		this._stageIndex = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_TrialTowerSnapshotClient): any {
		switch (k) {
			case E_TrialTowerSnapshotClient.PLAYER: return this._player;
			case E_TrialTowerSnapshotClient.STAGE_INDEX: return this._stageIndex;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_TrialTowerSnapshotClient, v: any): void {
		switch (k) {
			case E_TrialTowerSnapshotClient.PLAYER: this._player = v; break;
			case E_TrialTowerSnapshotClient.STAGE_INDEX: this._stageIndex = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//玩家
		if (this._player) {
			this._player.destroy();
			this._player = null;
		}
		if (!fromDestroy) {
			this._player = PlayerSnapshot.create();
		}
		//当前层数
		this._stageIndex = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._player) {
			json.player = this._player.stringify(false);
		}
		if (this._stageIndex) {
			json.stageIndex = this._stageIndex;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.player) {
			this._player.destroy();
			this._player = PlayerSnapshot.create(json.player);
		}
		if (json.stageIndex) {
			this._stageIndex = json.stageIndex;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		this._player.toBytes(byte);
		byte.writeUint16(this._stageIndex);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._player.fromBytes(byte);
		this._stageIndex = byte.readUint16();
		return this;
	}


	/**克隆*/
	public clone(): TrialTowerSnapshotClient {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = TrialTowerSnapshotClient.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = TrialTowerSnapshotClient.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//玩家
			if (idx === E_TrialTowerSnapshotClient.PLAYER) {
				const fui: string = us[i + 1];
				if (this._player) {
					this._player.processUpdate(fui);
				}
				else {
					console.error('TrialTowerSnapshotClient player is null when update.');
				}
				IAsync.dispatch(eventID, idx);
				i += 2;
				continue;
			}
			//当前层数
			if (idx === E_TrialTowerSnapshotClient.STAGE_INDEX) {
				const oldv = this._stageIndex;
				this._stageIndex = us[i + 1];
				IAsync.dispatch(eventID, idx, this._stageIndex, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in TrialTowerSnapshotClient with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: TrialTowerSnapshotClient): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		//玩家
		{
			const ui = this._player.getCompareInfo(other._player);
			if (ui && ui.length > 0) {
				updates.push(E_TrialTowerSnapshotClient.PLAYER, ui);
			}
		}
		if (this._stageIndex !== other._stageIndex) {
			updates.push(E_TrialTowerSnapshotClient.STAGE_INDEX, this._stageIndex);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(TrialTowerSnapshotClient.TOTAL_EVENT_ID, this.getV(0));
	}

}
