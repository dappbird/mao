import { Byte } from '../../api/io/Byte';
import { PlayerSnapshot } from './PlayerSnapshot';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**通用排行榜属性枚举*/
export const enum E_RankComSnapshotClient {
	/**玩家*/
	PLAYER = 0,
	/**分数*/
	SCORE = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**通用排行榜*/
export class RankComSnapshotClient {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_RANK_COM_SNAPSHOT_CLIENT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_RANK_COM_SNAPSHOT_CLIENT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: RankComSnapshotClient[] = [];

	/**创建入口*/
	public static create(json?: string): RankComSnapshotClient {
		const c = this.POOL.pop() || new RankComSnapshotClient();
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
	/**分数 (long)*/
	protected _score: number;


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
		if (RankComSnapshotClient.POOL.indexOf(this) === -1) {
			RankComSnapshotClient.POOL.push(this);
		}
	}

	/**玩家*/
	public get player() {
		return this._player;
	}


	/**分数*/
	public get score() {
		return this._score;
	}


	/**分数*/
	public set score(v: number) {
		this._score = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_RankComSnapshotClient): any {
		switch (k) {
			case E_RankComSnapshotClient.PLAYER: return this._player;
			case E_RankComSnapshotClient.SCORE: return this._score;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_RankComSnapshotClient, v: any): void {
		switch (k) {
			case E_RankComSnapshotClient.PLAYER: this._player = v; break;
			case E_RankComSnapshotClient.SCORE: this._score = v; break;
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
		//分数
		this._score = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._player) {
			json.player = this._player.stringify(false);
		}
		if (this._score) {
			json.score = this._score;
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
		if (json.score) {
			this._score = json.score;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		this._player.toBytes(byte);
		byte.writeLongNumber(this._score);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._player.fromBytes(byte);
		this._score = byte.readLongNumber();
		return this;
	}


	/**克隆*/
	public clone(): RankComSnapshotClient {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = RankComSnapshotClient.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = RankComSnapshotClient.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//玩家
			if (idx === E_RankComSnapshotClient.PLAYER) {
				const fui: string = us[i + 1];
				if (this._player) {
					this._player.processUpdate(fui);
				}
				else {
					console.error('RankComSnapshotClient player is null when update.');
				}
				IAsync.dispatch(eventID, idx);
				i += 2;
				continue;
			}
			//分数
			if (idx === E_RankComSnapshotClient.SCORE) {
				const oldv = this._score;
				this._score = us[i + 1];
				IAsync.dispatch(eventID, idx, this._score, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in RankComSnapshotClient with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: RankComSnapshotClient): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		//玩家
		{
			const ui = this._player.getCompareInfo(other._player);
			if (ui && ui.length > 0) {
				updates.push(E_RankComSnapshotClient.PLAYER, ui);
			}
		}
		if (this._score !== other._score) {
			updates.push(E_RankComSnapshotClient.SCORE, this._score);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(RankComSnapshotClient.TOTAL_EVENT_ID, this.getV(0));
	}

}
